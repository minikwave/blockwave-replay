/**
 * End-to-end example: SoftPay receipt → pin → internal replay → policy signal.
 *
 * Usage (private environment):
 *   INTERNAL_RPC_URL=http://internal-node:8545 \
 *   npx tsx integrations/verify-softpay.ts path/to/receipt.json
 */
import fs from 'fs/promises';
import { internalReplayFromEnv } from './internal-replay-provider';
import { softPayToReplay, diffToPolicy, SoftPayReceipt } from './softpay-adapter';
import { PinPipeline } from './pin-pipeline';
import { DefaultDiffProvider } from '../core/diff';
import { BlockwaveReplay } from '../core';
import { FilePinProvider } from '../core/pin-file';

async function main() {
  const receiptPath = process.argv[2];
  if (!receiptPath) {
    console.error('Usage: npx tsx integrations/verify-softpay.ts <receipt.json>');
    process.exit(1);
  }

  const receipt: SoftPayReceipt = JSON.parse(await fs.readFile(receiptPath, 'utf-8'));

  // 1. Pin
  const pipeline = new PinPipeline('./.pins-private');
  const pinned = await pipeline.pinFromSoftPay(receipt);
  console.log(`Pinned: ${pinned.id}`);

  // 2. Optional ledger cross-check (example)
  await pipeline.crossCheck(pinned.id, {
    status: receipt.status === 'success' ? 'success' : 'reverted',
    txHash: receipt.txHash,
  });

  // 3. Replay with internal provider
  const { input, expected } = softPayToReplay(receipt);
  const replayProvider = internalReplayFromEnv();
  const diffProvider = new DefaultDiffProvider();
  const pinProvider = new FilePinProvider('./.pins');

  const core = new BlockwaveReplay(pinProvider, replayProvider, diffProvider);
  const diff = await core.verify(input, expected);

  // 4. Policy signal
  const decision = diffToPolicy(receipt, diff);

  console.log('\n=== Policy Decision ===');
  console.log(`Signal:  ${decision.signal}`);
  console.log(`Reason:  ${decision.reason}`);
  console.log(`Receipt: ${decision.receiptId}`);
  if (decision.diff) {
    console.log('\n' + diffProvider.toReport(decision.diff));
  }

  // Exit non-zero on FAILED so CI / workers can react
  process.exit(decision.signal === 'FAILED' ? 1 : 0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
