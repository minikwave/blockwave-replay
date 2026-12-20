import type { ExecutionInput, ExecutionResult, DiffResult } from '../core/types.ts';
import { isDeepStrictEqual } from 'node:util';

export interface SoftPayReceipt {
  id: string;
  executionId?: string;
  chainId: string;
  txHash: string;
  status: 'success' | 'reverted' | 'pending';
  version?: string;
  forkBlockNumber?: number;
  context?: ExecutionResult['context'];
  logs?: NonNullable<ExecutionResult['receipt']>['logs'];
  gasUsed?: string;
  stateRoot?: string;
}

export type LedgerResult =
  | { source: 'ledger'; entryId: string; receiptId: string; chainId: string; txHash: string;
      status: 'success' | 'reverted'; logs: SoftPayReceipt['logs'] }
  | { status: 'pending' | 'timeout' | 'unavailable' };

export interface CrossCheck {
  status: 'unverified' | 'timeout' | 'pending' | 'mismatch' | 'matched';
  ledgerMatch: boolean;
  entryId?: string;
  notes?: string;
}

export type PolicySignal = 'PASSED' | 'FAILED' | 'NEEDS_ATTENTION';
export interface PolicyDecision {
  signal: PolicySignal;
  receiptId: string;
  executionId?: string;
  diff?: DiffResult;
  reason: string;
}

export function softPayToReplay(receipt: SoftPayReceipt): {input: ExecutionInput; expected: ExecutionResult} {
  if (!/^[\w-]{1,120}$/.test(receipt.id) || !/^0x[0-9a-f]{64}$/i.test(receipt.txHash)
      || !/^[1-9]\d*$/.test(receipt.chainId) || !['success', 'pending', 'reverted'].includes(receipt.status)) {
    throw new Error('Invalid SoftPay receipt');
  }
  const version = receipt.version || 'softpay-replay-v0.1';
  const input: ExecutionInput = {
    version, chainId: receipt.chainId, target: {type: 'transaction', hash: receipt.txHash},
    config: {source:'softpay', receiptId: receipt.id, executionId: receipt.executionId,
      forkBlockNumber: receipt.forkBlockNumber, ...receipt.context},
  };
  const expected: ExecutionResult = {
    version, chainId: receipt.chainId, target: input.target, context: receipt.context,
    stateRoot: receipt.stateRoot, executedAt: new Date().toISOString(),
    receipt: {status: receipt.status, gasUsed: receipt.gasUsed || '0', logs: receipt.logs || []},
  };
  return {input, expected};
}

// A trusted connector supplies a separate record. Never infer it from a receipt.
export function compareLedger(input: ExecutionInput, expected: ExecutionResult, entry?: LedgerResult): CrossCheck {
  if (entry?.status === 'pending' || entry?.status === 'timeout') {
    return {status: entry.status, ledgerMatch: false};
  }
  if (!entry || !('source' in entry) || entry.source !== 'ledger' || !entry.entryId
      || entry.entryId === input.config?.receiptId || !entry.receiptId || !entry.txHash
      || !entry.chainId || !Array.isArray(entry.logs)) return {status: 'unverified', ledgerMatch: false};
  const ledgerMatch = entry.receiptId === input.config?.receiptId && entry.txHash === input.target.hash
    && entry.chainId === input.chainId && entry.status === expected.receipt?.status
    && isDeepStrictEqual(entry.logs, expected.receipt?.logs);
  return {status: ledgerMatch ? 'matched' : 'mismatch', entryId: entry.entryId, ledgerMatch};
}

export function diffToPolicy(receipt: SoftPayReceipt, diff?: DiffResult, ledger?: CrossCheck): PolicyDecision {
  const decision = (signal: PolicySignal, reason: string) =>
    ({signal, reason, diff, receiptId: receipt.id, executionId: receipt.executionId});
  if (receipt.status === 'pending') return decision('NEEDS_ATTENTION', 'receipt_pending');
  if (receipt.status === 'reverted') return decision('FAILED', 'receipt_reverted');
  if (ledger?.status === 'mismatch') return decision('FAILED', 'ledger_mismatch');
  if (receipt.status !== 'success' || ledger?.status !== 'matched' || !ledger.ledgerMatch || !ledger.entryId) {
    return decision('NEEDS_ATTENTION', 'ledger_' + (ledger?.status || 'unverified'));
  }
  if (!diff) return decision('NEEDS_ATTENTION', 'replay_unavailable');
  if (!diff.matched || diff.differences.some(d => d.severity === 'critical')) {
    return decision('FAILED', 'replay_mismatch');
  }
  if (diff.differences.some(d => d.severity === 'warning')) return decision('NEEDS_ATTENTION', 'replay_warning');
  return decision('PASSED', 'ledger_and_replay_match');
}
