# Private Integration Foundations (P0)

Practical building blocks for connecting Blockwave Replay to internal systems.

These modules are designed for **private deployment**. They contain no secrets and read configuration from the environment.

## Components

| Module | Purpose |
|--------|---------|
| `InternalReplayProvider` | Replay against an internal/private RPC or fork |
| `SoftPayAdapter` | Map SoftPay receipts to Replay inputs + policy signals |
| `pin-pipeline` | Collect transactions and cross-check expected results |

## Usage principle

- Public repo provides interfaces and reference implementations
- Private environments supply RPC URLs, receipt sources, and policy handlers
- Critical diffs surface as `FAILED` or `NEEDS_ATTENTION`
