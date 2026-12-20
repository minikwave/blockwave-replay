import type { DiffResult } from '../core/types.ts';
import {
  compareLedger, diffToPolicy, softPayToReplay,
  type LedgerResult, type SoftPayReceipt,
} from './softpay-adapter.ts';

export interface ReviewScope {
  tenantId: string;
  event: string;
  revision: number;
}

function id(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{1,120}$/.test(value);
}

/** Build a transport-neutral comparison. The consumer must supply trusted terms separately. */
export function createReviewEnvelope(
  scope: ReviewScope, receipt: SoftPayReceipt, entry?: LedgerResult, diff?: DiffResult,
) {
  if (!id(scope?.tenantId) || !id(scope.event) || !Number.isSafeInteger(scope.revision)
      || scope.revision < 1 || !id(receipt?.executionId) || !id(receipt.id)) {
    throw new Error('Invalid review scope');
  }
  const { input, expected } = softPayToReplay(receipt);
  const ledger = compareLedger(input, expected, entry);
  if (ledger.entryId !== undefined && !id(ledger.entryId)) throw new Error('Invalid ledger reference');
  if (diff && (typeof diff.matched !== 'boolean' || !Array.isArray(diff.differences) ||
      diff.differences.some(d => !d || !['info', 'warning', 'critical'].includes(d.severity)))) {
    throw new Error('Invalid replay differences');
  }
  const { signal, reason } = diffToPolicy(receipt, diff, ledger);
  return {
    schema: 'blockwave.replay.review.v1',
    tenantId: scope.tenantId, event: scope.event, revision: scope.revision,
    executionId: receipt.executionId, receiptId: receipt.id, receiptStatus: receipt.status,
    chainId: receipt.chainId, txHash: receipt.txHash,
    ledger: { status: ledger.status, entryId: ledger.entryId ?? null },
    signal, reason,
    // No raw differences, logs, trusted order terms or instructions for the consumer.
    diff: diff ? {
      matched: diff.matched, differences: diff.differences.map(({ severity }) => ({ severity })),
    } : null,
  } as const;
}
