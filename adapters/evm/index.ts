import { ReplayProvider, PinnedExecution, ExecutionResult, ReplayOptions } from '../../core/types';
import { executeReplay } from './executor';

export interface EvmReplayConfig {
  rpcUrl: string;
  forkBlockNumber?: number;
  chainId: number;
  timeoutMs?: number;
}

export class EvmReplayProvider implements ReplayProvider {
  constructor(private config: EvmReplayConfig) {}

  supports(chainId: string): boolean {
    return !isNaN(Number(chainId));
  }

  async replay(pinned: PinnedExecution, options?: ReplayOptions): Promise<ExecutionResult> {
    if (!this.supports(pinned.input.chainId)) {
      throw new Error(`Unsupported chainId: ${pinned.input.chainId}`);
    }

    const result = await executeReplay({
      rpcUrl: this.config.rpcUrl,
      forkBlockNumber: this.config.forkBlockNumber ?? (pinned.input.config?.forkBlockNumber as number | undefined),
      target: pinned.input.target,
      timeoutMs: options?.timeoutMs ?? this.config.timeoutMs ?? 30_000,
      collectTrace: options?.collectRawLogs ?? false,
    });

    return {
      version: pinned.input.version,
      chainId: pinned.input.chainId,
      target: pinned.input.target,
      stateRoot: result.stateRoot,
      receipt: {
        status: result.receipt.status === '0x1' || result.receipt.status === 'success' ? 'success' : 'reverted',
        gasUsed: result.receipt.gasUsed,
        logs: result.receipt.logs,
      },
      rawLogs: result.trace ? JSON.stringify(result.trace) : undefined,
      executedAt: new Date().toISOString(),
    };
  }
}
