import fs from 'node:fs/promises';
import { internalReplayFromEnv } from './internal-replay-provider.ts';
import { diffToPolicy, type SoftPayReceipt, type LedgerResult } from './softpay-adapter.ts';
import { PinPipeline } from './pin-pipeline.ts';
import { deliverDecision } from './softagent-inbox.ts';
import { DefaultDiffProvider } from '../core/diff.ts';
import { createReviewEnvelope } from './review-envelope.ts';

const [receiptPath, ledgerPath, scopePath] = process.argv.slice(2);
if (!receiptPath) throw new Error('Usage: npm run verify:softpay -- receipt.json [ledger.json [scope.json]]');
if (ledgerPath && await fs.realpath(ledgerPath) === await fs.realpath(receiptPath)) {
  throw new Error('An independent ledger export is required');
}
const receipt: SoftPayReceipt = JSON.parse(await fs.readFile(receiptPath, 'utf8'));
const pipeline = new PinPipeline('./.pins-private');
const pinned = await pipeline.pinFromSoftPay(receipt);
let ledger: LedgerResult | undefined;
if (ledgerPath) {
  try { ledger = JSON.parse(await fs.readFile(ledgerPath, 'utf8')); }
  catch { ledger = { status: 'unavailable' }; }
}
const verified = await pipeline.crossCheck(pinned.id, ledger);
let diff;
if (verified?.crossCheck.ledgerMatch && receipt.status === 'success') {
  try {
    const actual = await internalReplayFromEnv().replay(pinned);
    diff = new DefaultDiffProvider().compare(pinned.expected, actual);
  } catch {
    console.error('Replay unavailable. Keep this receipt on hold.');
  }
}
const decision = diffToPolicy(receipt, diff, verified?.crossCheck);
if (scopePath) {
  const scope = JSON.parse(await fs.readFile(scopePath, 'utf8'));
  const review = createReviewEnvelope(scope, receipt, ledger, diff);
  console.log(JSON.stringify(review));
} else {
  const ack = await deliverDecision('./.pins-private/inbox', decision);
  console.log(JSON.stringify({decision, ack}));
}
process.exitCode = decision.signal === 'PASSED' ? 0 : decision.signal === 'FAILED' ? 1 : 2;
