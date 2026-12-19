# Contributing

## Adding a new sample

1. Use `npm run pin-from-tx -- <txHash> samples/my-sample`
2. Review and commit `input.json` and `expected.json`
3. Add a short README.md in the sample directory

## Adding a chain adapter

Implement the `ReplayProvider` interface from `core/types.ts`.

## Improving diff rules

Modify `core/diff.ts`. Critical fields for financial scenarios are currently:
- receipt.status
- receipt.logs (address, topics, data)

## Development

```bash
npm install
npm run anvil:up
npm run sample:usdc
```
