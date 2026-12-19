# Blockwave Replay

Research tooling for reproducible blockchain execution, with public framing for related Blockwave components.

Pin a transaction → Re-execute it → Verify the outcome.

Applicable to payment, remittance, and other financial execution scenarios in synthetic or test environments.

## What it does

- Pins execution inputs and expected results
- Replays transactions on a forked EVM environment (Anvil)
- Compares critical outcomes (status, event logs, amounts, participants)
- Produces structured diff reports

## Blockwave Components (Public Framing)

| Component | Focus | In this repo |
|-----------|-------|--------------|
| **Rethium** | Execution reproducibility & assurance | Core replay implementation |
| **BlockCore** | Recording & tracing execution | Pin providers + samples |
| **Areth** | Intelligence & analysis | Research templates & docs |
| **SoftFlow** | Execution flow research | Conceptual docs |
| **Blockwave** | Overall research module | Framing docs |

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

## Documentation

- [Blockwave overview](docs/blockwave.md)
- [Areth (analysis)](docs/areth.md)
- [BlockCore (recording)](docs/blockcore.md)
- [SoftFlow (flows)](docs/softflow.md)
- [Concepts (Rethium vs Areth)](docs/concepts.md)
- [Scope](docs/scope.md)
- [Research templates](research/README.md)

## Samples

| Sample | Description |
|--------|-------------|
| `usdc-transfer` | Stablecoin transfer event verification |
| `simple-payment` | Payment contract call verification |

## Integration

The core interfaces (`PinProvider`, `ReplayProvider`, `DiffProvider`) are designed to be used independently.
Private systems can implement their own providers while reusing the verification and reporting logic.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT
