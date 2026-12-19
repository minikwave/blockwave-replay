import fs from 'fs/promises';
import { execSync } from 'child_process';

async function main() {
  const samplesDir = 'samples';
  const entries = await fs.readdir(samplesDir, { withFileTypes: true });
  const samples = entries.filter(e => e.isDirectory()).map(e => e.name);

  let failed = 0;

  for (const sample of samples) {
    console.log(`\n=== Running ${sample} ===`);
    try {
      execSync(`npx tsx scripts/run-sample.ts samples/${sample}`, { stdio: 'inherit' });
    } catch {
      failed++;
    }
  }

  console.log(`\nFinished. Failed: ${failed}/${samples.length}`);
  process.exit(failed > 0 ? 1 : 0);
}

main();
