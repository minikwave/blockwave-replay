import { FilePinProvider } from '../core/pin-file.ts';
import { DefaultDiffProvider } from '../core/diff.ts';
import { EvmReplayProvider } from '../adapters/evm/index.ts';
import { SyntheticReplayProvider } from '../core/synthetic.ts';
import { BlockwaveReplay } from '../core/index.ts';

async function main() {
  const pinId = process.argv[2];
  if (!pinId) {
    console.error('Usage: npm run reverify -- <pin-id>');
    process.exit(1);
  }

  const pinProvider = new FilePinProvider('./.pins');
  const diffProvider = new DefaultDiffProvider();
  const pin = await pinProvider.get(pinId);
  const replayProvider = pin?.input.config?.source === 'synthetic' ? new SyntheticReplayProvider() : new EvmReplayProvider({
    rpcUrl: process.env.RPC_URL || 'http://127.0.0.1:8545',
    chainId: Number(pin?.input.chainId),
  });

  const core = new BlockwaveReplay(pinProvider, replayProvider, diffProvider);
  const result = await core.reverify(pinId);

  if (!result) {
    console.error('Pin not found or no expected result');
    process.exit(1);
  }

  console.log(diffProvider.toReport(result));
  process.exit(result.matched && !result.differences.length ? 0 : 1);
}

main();
