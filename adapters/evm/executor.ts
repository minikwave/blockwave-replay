import { createPublicClient, createWalletClient, http } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { foundry } from 'viem/chains';

const ANVIL_DEFAULT_KEY = '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80' as const;

export interface ExecuteParams {
  rpcUrl: string;
  forkBlockNumber?: number;
  target: { type: 'transaction' | 'block'; hash: string };
  timeoutMs: number;
  collectTrace: boolean;
}

export interface EvmExecutionTrace {
  stateRoot?: string;
  receipt: {
    status: string;
    gasUsed: string;
    logs: Array<{
      address: string;
      topics: string[];
      data: string;
    }>;
  };
  trace?: unknown;
}

export async function executeReplay(params: ExecuteParams): Promise<EvmExecutionTrace> {
  const account = privateKeyToAccount(ANVIL_DEFAULT_KEY);

  const publicClient = createPublicClient({
    chain: foundry,
    transport: http(params.rpcUrl),
  });

  const walletClient = createWalletClient({
    account,
    chain: foundry,
    transport: http(params.rpcUrl),
  });

  if (params.forkBlockNumber) {
    await publicClient.request({
      method: 'anvil_reset',
      params: [{
        forking: {
          jsonRpcUrl: process.env.FORK_URL || 'https://eth.llamarpc.com',
          blockNumber: params.forkBlockNumber,
        },
      }],
    });
  }

  if (params.target.type !== 'transaction') {
    throw new Error('Only transaction replay is currently supported');
  }

  const originalTx = await publicClient.getTransaction({
    hash: params.target.hash as `0x${string}`,
  });

  const hash = await walletClient.sendTransaction({
    to: originalTx.to,
    data: originalTx.input,
    value: originalTx.value,
    gas: originalTx.gas,
  });

  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  const block = await publicClient.getBlock({ blockNumber: receipt.blockNumber });

  return {
    stateRoot: block.stateRoot,
    receipt: {
      status: receipt.status,
      gasUsed: receipt.gasUsed.toString(),
      logs: receipt.logs.map(log => ({
        address: log.address,
        topics: [...log.topics],
        data: log.data,
      })),
    },
  };
}
