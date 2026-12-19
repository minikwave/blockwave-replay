# Blockwave

Distributed systems earn trust through correctness, reproducibility, and verification.

Blockwave is the research module focused on blockchain-native execution systems that can be reused across financial and AI contexts.

## Capability Flow

1. Protocols
2. Transaction execution
3. State & receipts
4. Integrity checks

## Research Position

- Target: Protocol and infrastructure R&D teams
- Goal: Make execution outcomes reproducible
- Constraint: Research execution is not mainnet settlement

## Evaluation Approaches

### Execution Replay Comparison
Compare pinned versions and expected states against replay results.

### Transaction Execution Replay
1. Pin test chain and input
2. Compare execution outcomes
3. Check state and integrity

Evidence: execution version, outcome, and replay log.

### Protocol Research Validation
1. Define falsifiable hypothesis
2. Specify test environment and baseline
3. Record results and limitations

Evidence: source revision, experiment conditions, and review record.

## Relationship to Other Components

- **BlockCore**: Recording and tracing of execution
- **Rethium**: Assurance through reproducibility (implemented in this repository as replay)
- **Areth**: Intelligence and analysis of execution
- **SoftFlow**: Research tooling for execution flows

See also: [concepts.md](concepts.md), [scope.md](scope.md)
