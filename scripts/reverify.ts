import { FilePinProvider } from '../core/pin-file';
import { DefaultDiffProvider } from '../core/diff';
import { EvmReplayProvider } from '../adapters/evm';
import { BlockwaveReplay } from '../core';

async function main() {
  const pinId = process.argv[2];
  if (!pinId) {
    console.error('Usage: npm run reverify -- <pin-id>');
    process.exit(1);
  }

  const pinProvider = new FilePinProvider('./.pins');
  const diffProvider = new DefaultDiffProvider();
  const replayProvider = new EvmReplayProvider({
    rpcUrl: process.env.RPC_URL || 'http://127.0.0.1:8545',
    chainId: 1,
  });

  const core = new BlockwaveReplay(pinProvider, replayProvider, diffProvider);
  const result = await core.reverify(pinId);

  if (!result) {
    console.error('Pin not found or no expected result');
    process.exit(1);
  }

  console.log(diffProvider.toReport(result));
  process.exit(result.matched ? 0 : 1);
}

main();
