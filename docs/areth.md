# Areth

Intelligence and analysis for blockchain execution.

Areth focuses on understanding *why* an execution produced a given outcome, rather than solely verifying that it can be reproduced.

## Core Questions

- What patterns appear in execution traces?
- How do gas usage, state changes, or event sequences differ across environments?
- What hypotheses can be formed and tested about protocol behavior?

## Evaluation Method

Review protocol experiments:

1. Define a falsifiable hypothesis
2. Specify the test environment and baseline
3. Record the experiment log and reproduction conditions

Evidence to review: experiment log and reproduction conditions.

## Distinction from Rethium / Replay

| | Rethium (Replay) | Areth |
|--|------------------|-------|
| Primary question | Does re-execution match the expected outcome? | Why did this outcome occur? |
| Output | Diff report (matched / differences) | Analysis notes, hypothesis results, pattern observations |
| Focus | Assurance | Intelligence |

Replay (this repository) provides the reproducibility foundation. Areth builds analytical interpretation on top of reproducible executions.

## Research Note Template

```markdown
# Experiment: [Title]

## Hypothesis
[Falsifiable statement]

## Environment
- Chain / fork block:
- Client / version:
- Baseline:

## Observations
- ...

## Limitations
- ...

## Reproduction
- Input pin:
- Steps:
```

Areth materials in this repository are research framing and templates only. They do not include private analysis engines.
