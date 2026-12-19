# BlockCore

Systems for recording and tracing blockchain execution.

BlockCore addresses the need to pin and retain execution context so that later review or replay is possible.

## Onboarding Task

Review execution state.

- First step: Pin test inputs and version
- Evidence to review: Run logs and state comparison

## Public Scope

This repository demonstrates recording through:

- `PinProvider` / `FilePinProvider` — persists execution inputs and expected results
- Sample directories — versioned input + expected pairs
- Replay reports — captured outcomes

BlockCore in the broader Blockwave module may include additional tracing capabilities. The public surface here is limited to the pin-and-compare recording pattern used by replay.

## Relationship

BlockCore (record) → Rethium/Replay (reproduce & assure) → Areth (analyze)
