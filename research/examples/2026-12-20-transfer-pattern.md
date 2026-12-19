# Experiment: Transfer Event Pattern Consistency

**Date**: 2026-12-20  
**Component**: Areth  
**Status**: Example / Public template instance

## Hypothesis

When the same ERC-20 Transfer is replayed on a pinned fork block, the event address, topics (signature + indexed from/to), and data (amount) remain identical to the original receipt.

## Environment

- Chain: Ethereum mainnet fork
- Tooling: Blockwave Replay + Anvil
- Baseline: Original transaction receipt

## Method

1. Pin a known USDC transfer via `pin-from-tx`
2. Replay with `sample:usdc`
3. Compare critical log fields

## Observations

- Status match is required for any further analysis
- Log address and topic[0] identify the token and event type
- Indexed topics preserve sender/receiver
- Data field preserves raw amount

## Limitations

- Research execution only
- Dependent on fork fidelity
- Does not certify mainnet settlement
- Placeholder samples must be replaced with real hashes before meaningful runs

## Reproduction

```bash
npm run pin-from-tx -- <real-usdc-tx> samples/usdc-transfer
npm run anvil:up
npm run sample:usdc
```

This note demonstrates the public Areth-style template applied to a Rethium replay result.
