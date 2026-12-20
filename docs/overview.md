# Blockwave Replay — Public Overview

This repository demonstrates **reproducible blockchain execution** in a form that can be inspected, run, and extended.

## What an external observer can verify

1. **Pin** an execution input and expected outcome
2. **Replay** a deterministic fixture or request a read-only transaction trace
3. **Diff** critical fields (status, event logs, participants, amounts)
4. **Report** structured results

## Financial applicability

Samples are framed around payment and remittance patterns:

- Stablecoin transfer events
- Payment-related contract calls

These are synthetic/research scenarios. They illustrate how execution reproducibility can support verification of financial flows without claiming production settlement.

## Component map (public)

```
Blockwave (research framing)
├── BlockCore   — recording / pinning
├── Rethium    — reproducibility & assurance  ← this repo (replay)
├── Areth      — analysis & intelligence     ← templates + docs
└── SoftFlow   — execution flow concepts     ← conceptual docs
```

## Limitations (explicit)

- Research execution tooling
- Not a production client or settlement system
- Samples implement a small offline debit model. They do not emulate an entire chain.
- Demos of private products remain available only on request

## Next steps for users

```bash
npm ci --ignore-scripts
npm test
npm run sample:all
```

For an optional trace, set RPC_URL to an authorized research node which supports debug_traceTransaction with callTracer and withLog. Run `npm run pin-from-tx -- <txHash> samples/my-case`, then `node --experimental-transform-types scripts/run-sample.ts samples/my-case`. Keep private pins outside the repository. The trace uses the original sender and transaction position and checks the block and timestamp. The adapter never resets the node or submits another transaction. A block's final state root does not identify the state after one transaction. Nested calls are rejected until their global log order is supported.
