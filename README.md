# Blockwave Replay

Research tooling for reproducible blockchain execution.

**Public demonstration** of pinning, replaying, and verifying blockchain execution outcomes, with framing for related Blockwave research components.

## Quick demonstration

```bash
git clone https://github.com/minikwave/blockwave-replay
cd blockwave-replay
npm ci --ignore-scripts
npm test
npm run sample:all
```

## What you can inspect

- Core replay interfaces and EVM adapter
- Payment/remittance-oriented samples
- Structured diff reports
- Public research framing (Blockwave, Areth, BlockCore, SoftFlow)
- Experiment templates

## Documentation

- [Public overview](docs/overview.md)
- [Blockwave](docs/blockwave.md)
- [Areth](docs/areth.md)
- [BlockCore](docs/blockcore.md)
- [SoftFlow](docs/softflow.md)
- [Concepts](docs/concepts.md)
- [Research templates](research/README.md)

## Status

Use Node 22.14 or later with TypeScript transform support. The default suite is offline. Two deterministic models simulate debits and event logs. They do not run contracts, send transactions or prove settlement. A difference or warning makes the sample command fail.

For a private research node, see [the trace workflow](docs/overview.md). For ledger decisions and the local SoftAgent reference consumer, see [the integration contract](integrations/README.md). Legacy pins without sender, block, transaction position and timestamp must be regenerated.

## License

MIT
