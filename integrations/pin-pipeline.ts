import fs from 'fs/promises';
import path from 'path';
import { ExecutionInput, ExecutionResult } from '../core/types';
import { SoftPayReceipt, softPayToReplay } from './softpay-adapter';

export interface PinRecord {
  id: string;
  source: 'softpay' | 'manual' | 'chain';
  input: ExecutionInput;
  expected: ExecutionResult;
  pinnedAt: string;
  crossCheck?: {
    ledgerMatch: boolean;
    notes?: string;
  };
}

/**
 * Simple file-based pin pipeline for private use.
 * Collects SoftPay receipts (or raw tx descriptors) and writes pin records.
 */
export class PinPipeline {
  constructor(private outDir: string) {}

  async pinFromSoftPay(receipt: SoftPayReceipt, crossCheckNotes?: string): Promise<PinRecord> {
    const { input, expected } = softPayToReplay(receipt);

    const record: PinRecord = {
      id: `pin_${receipt.id}`,
      source: 'softpay',
      input,
      expected,
      pinnedAt: new Date().toISOString(),
      crossCheck: {
        ledgerMatch: true, // caller can override after external ledger check
        notes: crossCheckNotes,
      },
    };

    await this.save(record);
    return record;
  }

  /**
   * Cross-check helper: compare pinned expected receipt with an internal ledger entry.
   * Returns updated record.
   */
  async crossCheck(
    pinId: string,
    ledger: { status?: string; txHash?: string; logs?: unknown }
  ): Promise<PinRecord | null> {
    const record = await this.load(pinId);
    if (!record) return null;

    const statusMatch = !ledger.status || ledger.status === record.expected.receipt?.status;
    const hashMatch = !ledger.txHash || ledger.txHash === record.input.target.hash;

    record.crossCheck = {
      ledgerMatch: statusMatch && hashMatch,
      notes: statusMatch && hashMatch ? 'Ledger cross-check passed' : 'Ledger mismatch',
    };

    await this.save(record);
    return record;
  }

  private async save(record: PinRecord) {
    await fs.mkdir(this.outDir, { recursive: true });
    const file = path.join(this.outDir, `${record.id}.json`);
    await fs.writeFile(file, JSON.stringify(record, null, 2));
  }

  private async load(id: string): Promise<PinRecord | null> {
    try {
      const data = await fs.readFile(path.join(this.outDir, `${id}.json`), 'utf-8');
      return JSON.parse(data);
    } catch {
      return null;
    }
  }

  async list(): Promise<PinRecord[]> {
    try {
      const files = await fs.readdir(this.outDir);
      const records = await Promise.all(
        files.filter(f => f.endsWith('.json')).map(async f => {
          const data = await fs.readFile(path.join(this.outDir, f), 'utf-8');
          return JSON.parse(data) as PinRecord;
        })
      );
      return records;
    } catch {
      return [];
    }
  }
}
