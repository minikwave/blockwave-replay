import { ReplayProvider, PinnedExecution, ExecutionResult, ReplayOptions } from '../core/types';
import { executeReplay } from '../adapters/evm/executor';

export interface InternalReplayConfig {
  /** Internal or private RPC endpoint */
  rpcUrl: string;
  /** Optional fork URL used by anvil_reset (defaults to rpcUrl) */
  forkUrl?: string;
  chainId: number;
  defaultForkBlock?: number;
  timeoutMs?: number;
}

/**
 * ReplayProvider for internal/private nodes.
 * Same interface as the public EvmReplayProvider.
 *
 * Set RPC_URL (and optionally FORK_URL) in the environment
 * or pass config directly.
 */
export class InternalReplayProvider implements ReplayProvider {
  constructor(private config: InternalReplayConfig) {}

  supports(chainId: string): boolean {
    return Number(chainId) === this.config.chainId || !isNaN(Number(chainId));
  }

  async replay(pinned: PinnedExecution, options?: ReplayOptions): Promise<ExecutionResult> {
    const forkBlock = (pinned.input.config?.forkBlockNumber as number | undefined)
      ?? this.config.defaultForkBlock;

    const result = await executeReplay({
      rpcUrl: this.config.rpcUrl,
      forkBlockNumber: forkBlock,
      target: pinned.input.target,
      timeoutMs: options?.timeoutMs ?? this.config.timeoutMs ?? 60_000,
      collectTrace: options?.collectRawLogs ?? false,
    });

    return {
      version: pinned.input.version,
      chainId: pinned.input.chainId,
      target: pinned.input.target,
      stateRoot: result.stateRoot,
      receipt: {
        status: result.receipt.status === '0x1' || result.receipt.status === 'success'
          ? 'success'
          : 'reverted',
        gasUsed: result.receipt.gasUsed,
        logs: result.receipt.logs,
      },
      executedAt: new Date().toISOString(),
    };
  }
}

/** Factory that reads from environment (for private deployments). */
export function internalReplayFromEnv(): InternalReplayProvider {
  const rpcUrl = process.env.INTERNAL_RPC_URL || process.env.RPC_URL;
  if (!rpcUrl) {
    throw new Error('INTERNAL_RPC_URL or RPC_URL is required');
  }

  return new InternalReplayProvider({
    rpcUrl,
    forkUrl: process.env.FORK_URL,
    chainId: Number(process.env.CHAIN_ID || '1'),
    defaultForkBlock: process.env.FORK_BLOCK ? Number(process.env.FORK_BLOCK) : undefined,
    timeoutMs: process.env.REPLAY_TIMEOUT_MS ? Number(process.env.REPLAY_TIMEOUT_MS) : undefined,
  });
}
