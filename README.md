# Blockwave Replay

Research tooling for reproducible blockchain execution.

Pin a transaction → Re-execute it → Verify the outcome.

Applicable to payment, remittance, and other financial execution scenarios in synthetic or test environments.

## What it does

- Pins execution inputs and expected results
- Replays transactions on a forked EVM environment (Anvil)
- Compares critical outcomes (status, event logs, amounts, participants)
- Produces structured diff reports

## What it is not

- Not a production consensus client
- Not a mainnet settlement system
- Not a wallet or payment processor

## Quick Start

```bash
git clone https://github.com/minikwave/blockwave-replay
cd blockwave-replay
npm install

# Start local fork
npm run anvil:up

# Run sample (USDC transfer)
npm run sample:usdc
```

## Samples

| Sample | Description |
|--------|-------------|
| `usdc-transfer` | Stablecoin transfer event verification |
| `simple-payment` | Payment contract call verification |

## Core Concepts

- **Rethium**: Execution reproducibility and assurance (this repository)
- **Areth**: Execution analysis and intelligence (future extension)

## Integration

The core interfaces (`PinProvider`, `ReplayProvider`, `DiffProvider`) are designed to be used independently.
Private systems can implement their own providers while reusing the verification and reporting logic.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT
