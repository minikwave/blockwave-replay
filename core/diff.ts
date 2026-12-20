import type { DiffProvider, DiffResult, ExecutionResult, DiffOptions } from './types.ts';
import fs from 'fs/promises';

export class DefaultDiffProvider implements DiffProvider {
  compare(expected: ExecutionResult, actual: ExecutionResult, options: DiffOptions = {}): DiffResult {
    const differences: DiffResult['differences'] = [];
    function check(field: string, exp: unknown, act: unknown) {
      if (exp !== act || exp === undefined) {
        differences.push({ field, expected: exp, actual: act, severity: 'critical' });
      }
    }
    check('chainId', expected.chainId, actual.chainId);
    check('target.type', expected.target.type, actual.target.type);
    check('target.hash', expected.target.hash, actual.target.hash);
    if (expected.context) {
      for (const key of ['sender', 'blockNumber', 'transactionIndex', 'timestamp'] as const) {
        check('context.' + key, expected.context[key], actual.context?.[key]);
      }
    }
    if (!expected.receipt || !actual.receipt || expected.receipt.status === 'pending') {
      differences.push({ field: 'receipt.final', expected: 'final', actual: 'unknown', severity: 'critical' });
    }
    if (expected.receipt?.gasUsed && expected.receipt.gasUsed !== '0' &&
      expected.receipt.gasUsed !== actual.receipt?.gasUsed) {
      differences.push({field: 'receipt.gasUsed', expected: expected.receipt.gasUsed,
        actual: actual.receipt?.gasUsed, severity: 'warning'});
    }

    if (expected.receipt?.status !== actual.receipt?.status) {
      differences.push({
        field: 'receipt.status',
        expected: expected.receipt?.status,
        actual: actual.receipt?.status,
        severity: 'critical',
      });
    }

    const expLogs = expected.receipt?.logs ?? [];
    const actLogs = actual.receipt?.logs ?? [];

    if (expLogs.length !== actLogs.length) {
      differences.push({
        field: 'receipt.logs.length',
        expected: expLogs.length,
        actual: actLogs.length,
        severity: 'critical',
      });
    }

    const len = Math.min(expLogs.length, actLogs.length);
    for (let i = 0; i < len; i++) {
      const e = expLogs[i];
      const a = actLogs[i];

      if (e.address.toLowerCase() !== a.address.toLowerCase()) {
        differences.push({
          field: `receipt.logs[${i}].address`,
          expected: e.address,
          actual: a.address,
          severity: 'critical',
        });
      }

      if (JSON.stringify(e.topics) !== JSON.stringify(a.topics)) {
        differences.push({
          field: `receipt.logs[${i}].topics`,
          expected: e.topics,
          actual: a.topics,
          severity: 'critical',
        });
      }

      if (e.data.toLowerCase() !== a.data.toLowerCase()) {
        differences.push({
          field: `receipt.logs[${i}].data`,
          expected: e.data,
          actual: a.data,
          severity: 'critical',
        });
      }
    }

    if (expected.stateRoot && expected.stateRoot !== actual.stateRoot) {
      differences.push({
        field: 'stateRoot',
        expected: expected.stateRoot,
        actual: actual.stateRoot,
        severity: 'warning',
      });
    }

    const matched = differences.filter(d => d.severity === 'critical').length === 0;

    return {
      matched,
      differences,
      summary: matched
        ? differences.length ? 'Review replay warnings' : 'Execution reproduced successfully'
        : `Found ${differences.filter(d => d.severity === 'critical').length} critical difference(s)`,
    };
  }

  toReport(diff: DiffResult): string {
    if (diff.matched && !diff.differences.length) return '✅ ' + diff.summary;

    let report = `${diff.matched ? '⚠️' : '❌'} ${diff.summary}\n\n`;
    for (const d of diff.differences) {
      report += `- [${d.severity}] ${d.field}\n`;
      report += `  expected: ${JSON.stringify(d.expected)}\n`;
      report += `  actual:   ${JSON.stringify(d.actual)}\n\n`;
    }
    return report;
  }
}

export async function saveReport(diff: DiffResult, outputPath: string) {
  const provider = new DefaultDiffProvider();
  const content = `# Replay Report\n\n${provider.toReport(diff)}\n\nGenerated: ${new Date().toISOString()}`;
  await fs.writeFile(outputPath, content);
}
