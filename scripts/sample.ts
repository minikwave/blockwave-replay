import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { FilePinProvider } from '../core/pin-file.ts';
import { DefaultDiffProvider, saveReport } from '../core/diff.ts';
import { EvmReplayProvider } from '../adapters/evm/index.ts';
import { SyntheticReplayProvider } from '../core/synthetic.ts';
import { BlockwaveReplay } from '../core/index.ts';

export async function runSample(dir: string, offline = false) {
  const input = JSON.parse(await readFile(join(dir, 'input.json'), 'utf8'));
  const expected = JSON.parse(await readFile(join(dir, 'expected.json'), 'utf8'));
  const synthetic = input.config?.source === 'synthetic';
  if (!synthetic && offline) throw new Error('Only synthetic samples are allowed');
  const provider = synthetic ? new SyntheticReplayProvider() : new EvmReplayProvider({
    rpcUrl: process.env.RPC_URL || 'http://127.0.0.1:8545', chainId: Number(input.chainId),
  });
  const diff = new DefaultDiffProvider();
  const replay = new BlockwaveReplay(new FilePinProvider('./.pins'), provider, diff);
  const result = await replay.verify(input, expected);
  console.log(dir, diff.toReport(result));
  await saveReport(result, join(dir, 'last-report.md'));
  return result.matched && !result.differences.some(d => d.severity === 'warning');
}
