# USDC Transfer Replay Sample

Demonstrates verification of a stablecoin transfer.

## Current state

Placeholder hash. Replace before running:

```bash
npm run pin-from-tx -- 0x<real-usdc-transfer-hash> samples/usdc-transfer
```

## What is verified

- Transaction status (success/reverted)
- Transfer event address
- Topics (event signature, from, to)
- Data (amount)

## Run

```bash
npm run anvil:up
npm run sample:usdc
```

Critical mismatches fail the process (exit code 1).
