# Blockwave Replay — Public Overview

This repository demonstrates **reproducible blockchain execution** in a form that can be inspected, run, and extended.

## What an external observer can verify

1. **Pin** an execution input and expected outcome
2. **Replay** it in a controlled EVM fork (Anvil)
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
- Samples use placeholders until replaced with real pinned transactions
- Demos of private products remain available only on request

## Next steps for users

```bash
npm install
npm run pin-from-tx -- <txHash> samples/my-case
npm run anvil:up
npm run sample:all
```
