import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SyntheticReplayProvider } from '../core/synthetic.ts';
import { DefaultDiffProvider } from '../core/diff.ts';
import { PinPipeline } from '../integrations/pin-pipeline.ts';
import { deliverDecision } from '../integrations/softagent-inbox.ts';
import { createReviewEnvelope } from '../integrations/review-envelope.ts';
import { diffToPolicy, softPayToReplay } from '../integrations/softpay-adapter.ts';
import { executeReplay } from '../adapters/evm/executor.ts';

const load = async (path: string) => JSON.parse(await readFile(path, 'utf8'));
const receipt = await load('integrations/example-receipt.json');
const ledger = await load('integrations/example-ledger.json');
const input = await load('samples/usdc-transfer/input.json');
const expected = await load('samples/usdc-transfer/expected.json');
const provider = new SyntheticReplayProvider();
const pin = {input, expected, id:'demo', pinnedAt:input.config.timestamp};
const actual = await provider.replay(pin);
const compare = new DefaultDiffProvider();
const diff = compare.compare(expected, actual);

const scope = {tenantId:'tenant_demo', event:'review_demo', revision:1};
test('review envelope carries scoped comparison evidence without authority or raw logs', () => {
  const event = createReviewEnvelope(scope, receipt, ledger, diff);
  assert.equal(event.schema,'blockwave.replay.review.v1');
  assert.equal(event.signal,'PASSED');
  assert.deepEqual(event.ledger, {status:'matched', entryId:ledger.entryId});
  assert.deepEqual(event.diff,{matched:true,differences:[]});
  assert.equal(event.executionId, receipt.executionId);
  assert.equal(event.txHash, receipt.txHash);
  assert.deepEqual(createReviewEnvelope(scope,receipt,ledger,diff),event);
  for (const key of ['logs','action','capture','expected']) assert.equal(Object.hasOwn(event,key),false);
  const warned = createReviewEnvelope(scope, receipt, ledger,
    compare.compare({...expected, stateRoot:'0x01'}, actual));
  assert.equal(warned.signal,'NEEDS_ATTENTION');
  assert.deepEqual(warned.diff?.differences,[{severity:'warning'}]);
});

test('review scope, ledger and replay are independently required', () => {
  for (const patch of [{tenantId:''},{event:' '},{revision:0},{revision:1.5}])
    assert.throws(() => createReviewEnvelope({...scope,...patch}, receipt, ledger, diff));
  assert.throws(() => createReviewEnvelope(scope, {...receipt,executionId:undefined}, ledger, diff));
  assert.equal(createReviewEnvelope(scope,receipt,undefined,diff).signal,'NEEDS_ATTENTION');
  assert.equal(createReviewEnvelope(scope,receipt,ledger).signal,'NEEDS_ATTENTION');
  assert.equal(createReviewEnvelope(scope,receipt,{...ledger,logs:[]},diff).signal,'FAILED');
});

test('replay has independent inputs, ignores the expected receipt', async () => {
  assert.equal(diff.matched, true);
  const fake = structuredClone(expected);
  fake.receipt.logs[0].data = '0x00';
  assert.equal(compare.compare(fake, await provider.replay({...pin, expected:fake})).matched, false);
});

test('opening state, previous debits, sender, time and order are pinned', async () => {
  const next = structuredClone(pin);
  next.input.config.transactions[0].amountMinor = '1500000';
  assert.equal((await provider.replay(next)).receipt?.status, 'reverted');
  next.input.config.timestamp = '2026-12-20T01:00:00.000Z';
  assert.ok(compare.compare(expected, await provider.replay(next)).differences.some(d => d.field === 'context.timestamp'));
  next.input.config.sender = 'other';
  await assert.rejects(provider.replay(next));
  next.input.config.sender = input.config.sender;
  next.input.config.transactions.reverse();
  await assert.rejects(provider.replay(next));
});

test('a matching replay alone never passes', () => {
  assert.equal(diffToPolicy(receipt, diff).signal, 'NEEDS_ATTENTION');
  assert.equal(softPayToReplay({...receipt, status:'pending'}).expected.receipt?.status, 'pending');
  assert.equal(diffToPolicy({...receipt, status:'reverted'}, diff).signal, 'FAILED');
});

for (const [label, entry, signal, action] of [
  ['missing', undefined, 'NEEDS_ATTENTION', 'hold_for_review'],
  ['receipt used as ledger', receipt, 'NEEDS_ATTENTION', 'hold_for_review'],
  ['mismatch', {...ledger, txHash:'other'}, 'FAILED', 'block'],
  ['log mismatch', {...ledger, logs:[]}, 'FAILED', 'block'],
  ['pending', {status:'pending'}, 'NEEDS_ATTENTION', 'hold_for_review'],
  ['timeout', {status:'timeout'}, 'NEEDS_ATTENTION', 'hold_for_review'],
  ['success', ledger, 'PASSED', 'record'],
]) test('local SoftAgent inbox: ' + label, async t => {
  const dir = await mkdtemp(join(tmpdir(), 'replay-'));
  t.after(() => rm(dir,{recursive:true, force:true}));
  const pipeline = new PinPipeline(dir);
  const record = await pipeline.pinFromSoftPay(receipt);
  assert.equal(record.crossCheck.ledgerMatch, false);
  const checked = await pipeline.crossCheck(record.id, entry);
  const decision = diffToPolicy(receipt, diff, checked?.crossCheck);
  assert.equal(decision.signal, signal);
  const inbox = join(dir, 'inbox');
  const [first, retry] = [await deliverDecision(inbox, decision), await deliverDecision(inbox, decision)];
  assert.equal(first.action, action);
  assert.equal(first.duplicate, false);
  assert.equal(retry.duplicate, true);
  assert.equal((await readdir(inbox)).length, 1);
  assert.equal((await load(join(inbox, first.id + '.json'))).signal, signal);
  console.log(JSON.stringify({fixture:label, signal, action, retry: retry.duplicate}));
  if (label === 'success') {
    const warning = compare.compare({...expected, stateRoot:'0x01'}, actual);
    assert.match(compare.toReport(warning), /warning/);
    assert.equal(diffToPolicy(receipt, warning, checked?.crossCheck).signal, 'NEEDS_ATTENTION');
    assert.equal(diffToPolicy(receipt, undefined, checked?.crossCheck).signal, 'NEEDS_ATTENTION');
    assert.equal(diffToPolicy({...receipt, status:'pending'}, diff, checked?.crossCheck).signal, 'NEEDS_ATTENTION');
    assert.equal(diffToPolicy(receipt, {...diff, matched:false}, checked?.crossCheck).signal, 'FAILED');
  }
});

test('read-only trace uses original sender and position; refuses ambiguous calls', async t => {
  const hash = input.target.hash;
  const context = expected.context;
  const responses: Record<string,any> = {
    eth_chainId: '0x7a69',
    eth_getTransactionByHash: {hash, blockHash:'block', blockNumber:'0x2a', transactionIndex:'0x1', from:context.sender},
    eth_getBlockByHash: {hash:'block', number:'0x2a', timestamp:Date.parse(context.timestamp)/1000, transactions:['first', hash]},
    debug_traceTransaction: {from:context.sender, gasUsed:'0xfde8', logs:expected.receipt.logs},
  };
  t.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => {
    const {method} = JSON.parse(String(init.body));
    assert.ok(Object.hasOwn(responses, method));
    return Response.json({result:responses[method]});
  });
  const params = {rpcUrl:'http://test.invalid', chainId:31337, target: input.target,
    context, timeoutMs:1000, collectTrace:false};
  assert.deepEqual((await executeReplay(params)).receipt, expected.receipt);
  await assert.rejects(executeReplay({...params, context:{...context, transactionIndex:2}}));
  responses.debug_traceTransaction.calls = [{}];
  await assert.rejects(executeReplay(params));
});
