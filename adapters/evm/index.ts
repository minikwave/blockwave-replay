import type { ReplayProvider, PinnedExecution, ExecutionResult, ReplayOptions } from '../../core/types.ts';
import { executeReplay } from './executor.ts';

export interface EvmReplayConfig {
  rpcUrl: string;
  forkBlockNumber?: number;
  chainId: number;
  timeoutMs?: number;
}

export class EvmReplayProvider implements ReplayProvider {
  constructor(private config: EvmReplayConfig) {}

  supports(chainId: string) {
    return /^[1-9]\d*$/.test(chainId) && Number(chainId) === this.config.chainId;
  }

  async replay(pinned: PinnedExecution, options: ReplayOptions = {}): Promise<ExecutionResult> {
    if (!this.supports(pinned.input.chainId) || pinned.input.config?.source === 'synthetic') {
      throw new Error('Unsupported chain or input');
    }
    const { chainId, target, version } = pinned.input;
    const result = await executeReplay({
      rpcUrl: this.config.rpcUrl, chainId: this.config.chainId, target,
      context: pinned.expected?.context,
      forkBlockNumber: this.config.forkBlockNumber ?? pinned.input.config?.forkBlockNumber as number | undefined,
      timeoutMs: options.timeoutMs ?? this.config.timeoutMs ?? 30000,
      collectTrace: options.collectRawLogs ?? false,
    });
    return {chainId, target, version, context: result.context, receipt: result.receipt,
      rawLogs: result.trace ? JSON.stringify(result.trace) : undefined, executedAt:new Date().toISOString()};
  }
}
