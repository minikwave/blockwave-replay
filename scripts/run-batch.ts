import { runSample } from './sample.ts';

// Explicit allowlist: never contact an RPC when running the offline suite.
let failures = 0;
for (const name of ['usdc-transfer', 'simple-payment']) {
  try {
    if (!(await runSample('samples/' + name, true))) failures++;
  } catch (error) {
    console.error(error);
    failures++;
  }
}
if (failures) process.exitCode = 1;
