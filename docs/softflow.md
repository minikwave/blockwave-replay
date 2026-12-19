# SoftFlow

Research and tooling for blockchain execution flows.

SoftFlow focuses on synthetic event paths and the transitions between them.

## Onboarding Task

Review execution flow.

- First step: Define a synthetic event path
- Evidence to review: Transitions and error records

## Public Framing

A synthetic event path describes an ordered sequence of execution steps (for example: approve → transfer → receipt) without requiring a full production settlement system.

This repository does not implement a SoftFlow engine. The concept is documented here so that:

- Sample scenarios can be understood as instances of synthetic paths
- Future flow-level tooling can extend the existing pin/replay model
- Research notes can reference transitions and error records

## Example Synthetic Path (Payment)

1. Intent recorded
2. Authorization checked
3. Execution submitted
4. Receipt and events emitted
5. Outcome compared against expected

SoftFlow materials are conceptual and non-overlapping with the replay implementation.
