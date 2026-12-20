import { runSample } from './sample.ts';

if (!(await runSample(process.argv[2] ?? 'samples/usdc-transfer'))) process.exitCode = 1;
