import fs from 'fs/promises';
import { createPublicClient, http } from 'viem';
import { mainnet } from 'viem/chains';

async function main() {
  const txHash = process.argv[2];
  const outputDir = process.argv[3] || `samples/pinned-${txHash?.slice(0, 8)}`;

  if (!txHash) {
    console.error('Usage: npm run pin-from-tx -- <txHash> [outputDir]');
    process.exit(1);
  }

  const client = createPublicClient({
    chain: mainnet,
    transport: http(process.env.RPC_URL || 'https://eth.llamarpc.com'),
  });

  const receipt = await client.getTransactionReceipt({ hash: txHash as `0x${string}` });
  const block = await client.getBlock({ blockNumber: receipt.blockNumber });

  const input = {
    version: 'rethium-replay-v0.1.0',
    chainId: '1',
    target: { type: 'transaction', hash: txHash },
    config: {
      forkBlockNumber: Number(block.number) - 1,
      description: `Pinned from ${txHash}`,
    },
  };

  const expected = {
    version: 'rethium-replay-v0.1.0',
    chainId: '1',
    target: { type: 'transaction', hash: txHash },
    stateRoot: block.stateRoot,
    receipt: {
      status: receipt.status === 'success' ? 'success' : 'reverted',
      gasUsed: receipt.gasUsed.toString(),
      logs: receipt.logs.map(log => ({
        address: log.address,
        topics: [...log.topics],
        data: log.data,
      })),
    },
    executedAt: new Date().toISOString(),
  };

  await fs.mkdir(outputDir, { recursive: true });
  await fs.writeFile(`${outputDir}/input.json`, JSON.stringify(input, null, 2));
  await fs.writeFile(`${outputDir}/expected.json`, JSON.stringify(expected, null, 2));

  console.log(`Pinned to ${outputDir}`);
  console.log(`Fork block: ${input.config.forkBlockNumber}`);
}

main();
