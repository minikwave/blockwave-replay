import fs from 'fs/promises';
import path from 'path';
import { FilePinProvider } from '../core/pin-file';
import { DefaultDiffProvider, saveReport } from '../core/diff';
import { EvmReplayProvider } from '../adapters/evm';
import { BlockwaveReplay } from '../core';

async function main() {
  const sampleDir = process.argv[2] || 'samples/usdc-transfer';

  const input = JSON.parse(await fs.readFile(path.join(sampleDir, 'input.json'), 'utf-8'));
  const expected = JSON.parse(await fs.readFile(path.join(sampleDir, 'expected.json'), 'utf-8'));

  const pinProvider = new FilePinProvider('./.pins');
  const diffProvider = new DefaultDiffProvider();
  const replayProvider = new EvmReplayProvider({
    rpcUrl: process.env.RPC_URL || 'http://127.0.0.1:8545',
    chainId: Number(input.chainId),
    forkBlockNumber: input.config?.forkBlockNumber,
  });

  const core = new BlockwaveReplay(pinProvider, replayProvider, diffProvider);

  console.log(`Replaying ${input.target.hash}...`);
  const result = await core.verify(input, expected);

  console.log(diffProvider.toReport(result));
  await saveReport(result, path.join(sampleDir, 'last-report.md'));
  console.log(`Report saved to ${sampleDir}/last-report.md`);

  process.exit(result.matched ? 0 : 1);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
