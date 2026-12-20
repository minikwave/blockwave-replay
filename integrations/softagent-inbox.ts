import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { PolicyDecision } from './softpay-adapter.ts';

// A local reference consumer. There is deliberately no payment or retry action here.
export async function deliverDecision(dir: string, decision: PolicyDecision) {
  const { receiptId, executionId, signal, reason } = decision;
  if (!/^[\w-]+$/.test(receiptId) || !/^[\w-]+$/.test(reason)) throw new Error('Invalid id or reason');
  const action = signal === 'PASSED' ? 'record' : signal === 'FAILED' ? 'block' : 'hold_for_review';
  const event = {receiptId, executionId, signal, reason, action};
  const id = [receiptId, signal, reason].join('.');
  const filename = join(dir, id + '.json');
  await mkdir(dir, {recursive: true});
  try {
    await writeFile(filename, JSON.stringify(event), {flag: 'wx'});
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    if ((await readFile(filename, 'utf8')) !== JSON.stringify(event)) throw new Error('Conflicting delivery');
    return {id, action, duplicate: true};
  }
  return {id, action, duplicate: false};
}
