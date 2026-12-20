import fs from 'node:fs/promises';
import path from 'node:path';
import type { ExecutionInput, ExecutionResult } from '../core/types.ts';
import { compareLedger, softPayToReplay, type SoftPayReceipt, type CrossCheck, type LedgerResult } from './softpay-adapter.ts';

export interface PinRecord {
  id: string;
  source: 'softpay' | 'manual' | 'chain';
  input: ExecutionInput;
  expected: ExecutionResult;
  pinnedAt: string;
  crossCheck: CrossCheck;
}

export class PinPipeline {
  constructor(private outDir: string) {}

  async pinFromSoftPay(receipt: SoftPayReceipt, notes?: string): Promise<PinRecord> {
    const { input, expected } = softPayToReplay(receipt);
    const record: PinRecord = {
      id: 'pin_' + receipt.id, source: 'softpay', input, expected,
      pinnedAt: new Date().toISOString(), crossCheck: {status: 'unverified', ledgerMatch: false, notes},
    };
    await this.save(record);
    return record;
  }

  async crossCheck(pinId: string, ledger?: LedgerResult): Promise<PinRecord | null> {
    if (!/^pin_[\w-]+$/.test(pinId)) throw new Error('Invalid pin id');
    let data: string;
    try {
      data = await fs.readFile(path.join(this.outDir, pinId + '.json'), 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
      throw error;
    }
    const record: PinRecord = JSON.parse(data);
    if (record.id !== pinId) throw new Error('Pin id mismatch');
    record.crossCheck = compareLedger(record.input, record.expected, ledger);
    await this.save(record);
    return record;
  }

  private async save(record: PinRecord) {
    await fs.mkdir(this.outDir, {recursive: true});
    await fs.writeFile(path.join(this.outDir, record.id + '.json'), JSON.stringify(record, null, 2));
  }

  async list(): Promise<PinRecord[]> {
    const files = await fs.readdir(this.outDir).catch(error => {
      if (error.code === 'ENOENT') return [];
      throw error;
    });
    return Promise.all(files.filter(name => /^pin_[\w-]+\.json$/.test(name))
      .map(async name => JSON.parse(await fs.readFile(path.join(this.outDir, name), 'utf8'))));
  }
}
