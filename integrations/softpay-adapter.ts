import { ExecutionInput, ExecutionResult, DiffResult } from '../core/types';

/** Minimal SoftPay receipt shape used for mapping. */
export interface SoftPayReceipt {
  id: string;                    // e.g. rcpt_...
  executionId?: string;
  chainId: string;
  txHash: string;
  status: 'success' | 'reverted' | 'pending';
  version?: string;
  forkBlockNumber?: number;
  logs?: Array<{
    address: string;
    topics: string[];
    data: string;
  }>;
  gasUsed?: string;
  stateRoot?: string;
}

export type PolicySignal = 'PASSED' | 'FAILED' | 'NEEDS_ATTENTION';

export interface PolicyDecision {
  signal: PolicySignal;
  receiptId: string;
  executionId?: string;
  diff?: DiffResult;
  reason: string;
}

/**
 * Converts a SoftPay receipt into Blockwave Replay input + expected result.
 */
export function softPayToReplay(receipt: SoftPayReceipt): {
  input: ExecutionInput;
  expected: ExecutionResult;
} {
  const version = receipt.version || 'softpay-replay-v0.1';

  const input: ExecutionInput = {
    version,
    chainId: receipt.chainId,
    target: {
      type: 'transaction',
      hash: receipt.txHash,
    },
    config: {
      source: 'softpay',
      receiptId: receipt.id,
      executionId: receipt.executionId,
      forkBlockNumber: receipt.forkBlockNumber,
    },
  };

  const expected: ExecutionResult = {
    version,
    chainId: receipt.chainId,
    target: input.target,
    stateRoot: receipt.stateRoot,
    receipt: {
      status: receipt.status === 'success' ? 'success' : 'reverted',
      gasUsed: receipt.gasUsed || '0',
      logs: receipt.logs || [],
    },
    executedAt: new Date().toISOString(),
  };

  return { input, expected };
}

/**
 * Maps a DiffResult to a SoftAgent-style policy signal.
 *
 * - No critical diffs → PASSED
 * - Critical diffs → FAILED
 * - Only warnings → NEEDS_ATTENTION
 */
export function diffToPolicy(receipt: SoftPayReceipt, diff: DiffResult): PolicyDecision {
  const critical = diff.differences.filter(d => d.severity === 'critical');
  const warnings = diff.differences.filter(d => d.severity === 'warning');

  let signal: PolicySignal = 'PASSED';
  let reason = 'Replay matched expected outcome';

  if (critical.length > 0) {
    signal = 'FAILED';
    reason = `${critical.length} critical difference(s) in replay`;
  } else if (warnings.length > 0 || !diff.matched) {
    signal = 'NEEDS_ATTENTION';
    reason = warnings.length
      ? `${warnings.length} warning(s) in replay`
      : 'Replay did not fully match';
  }

  return {
    signal,
    receiptId: receipt.id,
    executionId: receipt.executionId,
    diff,
    reason,
  };
}
