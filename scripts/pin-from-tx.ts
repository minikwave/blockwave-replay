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

  if (!process.env.RPC_URL) throw new Error('Set RPC_URL to an authorized research node');
  const client = createPublicClient({
    chain: mainnet,
    transport: http(process.env.RPC_URL),
  });

  const receipt = await client.getTransactionReceipt({ hash: txHash as `0x${string}` });
  const block = await client.getBlock({ blockHash: receipt.blockHash });
  const chainId = String(await client.getChainId());
  const context = {
    sender: receipt.from.toLowerCase(), timestamp: new Date(Number(block.timestamp) * 1000).toISOString(),
    blockNumber: Number(block.number), transactionIndex: receipt.transactionIndex,
  };

  const input = {
    version: 'rethium-replay-v0.1.0',
    chainId,
    target: { type: 'transaction', hash: txHash },
    config: {
      forkBlockNumber: Number(block.number) - 1,
      ...context,
      description: `Pinned from ${txHash}`,
    },
  };

  const expected = {
    version: 'rethium-replay-v0.1.0',
    chainId,
    target: { type: 'transaction', hash: txHash },
    context,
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
