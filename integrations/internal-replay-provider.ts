import { EvmReplayProvider, type EvmReplayConfig } from '../adapters/evm/index.ts';

export interface InternalReplayConfig extends EvmReplayConfig {
  defaultForkBlock?: number;
  /** @deprecated The trace node is read only. No fork resets are performed. */
  forkUrl?: string;
}
export class InternalReplayProvider extends EvmReplayProvider {
  constructor(config: InternalReplayConfig) {
    super({...config, forkBlockNumber: config.defaultForkBlock ?? config.forkBlockNumber});
  }
}

export function internalReplayFromEnv() {
  const rpcUrl = process.env.INTERNAL_RPC_URL || process.env.RPC_URL;
  if (!rpcUrl) throw new Error('INTERNAL_RPC_URL or RPC_URL is required');
  return new InternalReplayProvider({
    rpcUrl, chainId: Number(process.env.CHAIN_ID || '1'),
    defaultForkBlock: process.env.FORK_BLOCK ? Number(process.env.FORK_BLOCK) : undefined,
    timeoutMs: process.env.REPLAY_TIMEOUT_MS ? Number(process.env.REPLAY_TIMEOUT_MS) : undefined,
  });
}
