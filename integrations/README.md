# Receipt, ledger and replay decisions

Run `npm test` for offline scenarios. Each uses an independent ledger fixture, a synthetic replay and a local SoftAgent-style file inbox. Neither private service is contacted.

```sh
npm run verify:softpay -- integrations/example-receipt.json
```

The example deliberately supplies no ledger. Expect exit 2 and a hold event in `.pins-private/inbox`. In a private research environment supply a second path to a trusted ledger export shaped like `example-ledger.json`, set INTERNAL_RPC_URL to a node that supports transaction tracing and set CHAIN_ID. The example files are synthetic. A file format cannot authenticate ledger provenance. The operator must ensure that the ledger connector is trusted and separate from the receipt producer.

| Evidence | Signal | Local consumer | Exit |
| --- | --- | --- | --- |
| Reverted transaction, ledger mismatch or critical replay difference | FAILED | block | 1 |
| Pending, timeout, missing ledger, missing replay or warnings | NEEDS_ATTENTION | hold_for_review | 2 |
| Successful receipt, independent matching record and clean replay | PASSED | record | 0 |

A ledger entry must identify a distinct entry ID, receipt ID, chain, hash, status and ordered event logs. Legacy pins with a boolean alone cannot pass. Check the same transaction again when evidence is delayed. Do not initiate another payment.

The sample inbox records each receipt/signal/reason once and acknowledges duplicates without repeating side effects. It is a reference consumer, not proof of delivery to any live SoftAgent deployment. Serialize processing for a receipt in this file-based example. Use durable idempotency and trusted input channels in a production integration. The signal records a comparison only. It cannot establish finality or authorize settlement.

## Optional internal comparison

Pass a third file containing a synthetic scope such as `{"tenantId":"tenant_demo","event":"evt_1","revision":1}` to `npm run --silent verify:softpay -- receipt.json ledger.json scope.json`. This mode emits one `blockwave.replay.review.v1` JSON object on stdout in place of the legacy file inbox acknowledgment. The pin and trace steps stay the same. No message is sent. Exit codes remain 0, 1 and 2.

The review binds the scope, execution, receipt, chain and transaction to the ledger comparison and replay severities. Its claims are unauthenticated. Independently bind the tenant, revision, expected transfer, original capture and trusted ledger at the consumer. Never populate those inputs from the envelope. Retain a hold for missing evidence. No retry, charge, finality or fulfillment authority is conveyed.
