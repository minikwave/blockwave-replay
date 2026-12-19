# USDC Transfer Replay Sample

This sample demonstrates verification of a stablecoin (USDC) transfer transaction.

## Setup

Replace the placeholder hash with a real USDC transfer:

```bash
npm run pin-from-tx -- 0x<real-usdc-transfer-hash> samples/usdc-transfer
```

## Run

```bash
npm run anvil:up
npm run sample:usdc
```

Verifies:
- Transaction success
- Transfer event (address, topics, data)
