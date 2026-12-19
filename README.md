# Blockwave Replay

Research tooling for reproducible blockchain execution.

**Public demonstration** of pinning, replaying, and verifying blockchain execution outcomes, with framing for related Blockwave research components.

## Quick demonstration

```bash
git clone https://github.com/minikwave/blockwave-replay
cd blockwave-replay
npm install
npm run anvil:up
# After replacing sample hashes:
npm run sample:usdc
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

Research tooling. Samples contain placeholders until real transactions are pinned. Not a production settlement system.

## License

MIT
