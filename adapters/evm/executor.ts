import type { ExecutionResult } from '../../core/types.ts';

export interface ExecuteParams {
  rpcUrl: string;
  chainId: number;
  forkBlockNumber?: number;
  target: { type: 'transaction' | 'block'; hash: string };
  timeoutMs: number;
  collectTrace: boolean;
  context?: ExecutionResult['context'];
}

export interface EvmExecutionTrace {
  context: NonNullable<ExecutionResult['context']>;
  receipt: NonNullable<ExecutionResult['receipt']>;
  trace?: unknown;
}

// Read only. The trace node re-executes the original transaction at its original index.
// Refuse nested calls until a provider can guarantee their global log order.
export async function executeReplay(params: ExecuteParams): Promise<EvmExecutionTrace> {
  if (params.target.type !== 'transaction' || !params.context) throw new Error('Pin transaction context first');
  const signal = AbortSignal.timeout(params.timeoutMs);
  async function rpc(method: string, args: unknown[]) {
    const response = await fetch(params.rpcUrl, {
      method: 'POST', headers: {'content-type': 'application/json'}, signal,
      body: JSON.stringify({jsonrpc:'2.0', id:1, method, params:args}),
    });
    if (!response.ok) throw new Error('RPC unavailable');
    const body = await response.json();
    if (body.error || body.result == null) throw new Error('RPC cannot supply ' + method);
    return body.result;
  }
  const hash = params.target.hash;
  if (Number(await rpc('eth_chainId', [])) !== params.chainId) throw new Error('Wrong chain');
  const tx = await rpc('eth_getTransactionByHash', [hash]);
  const block = await rpc('eth_getBlockByHash', [tx.blockHash, false]);
  const context = {
    sender: tx.from.toLowerCase(), transactionIndex: Number(tx.transactionIndex),
    blockNumber: Number(block.number), timestamp: new Date(Number(block.timestamp) * 1000).toISOString(),
  };
  const pin = params.context;
  if (tx.hash !== hash || block.hash !== tx.blockHash || Number(tx.blockNumber) !== context.blockNumber
    || block.transactions[context.transactionIndex] !== hash || pin.sender.toLowerCase() !== context.sender
    || pin.blockNumber !== context.blockNumber || pin.transactionIndex !== context.transactionIndex
    || pin.timestamp !== context.timestamp || (params.forkBlockNumber !== undefined
      && params.forkBlockNumber !== context.blockNumber - 1)) throw new Error('Pinned context changed');

  const trace = await rpc('debug_traceTransaction', [hash, {tracer:'callTracer', tracerConfig:{withLog:true}}]);
  if (trace.from?.toLowerCase() !== context.sender || trace.calls?.length || !trace.gasUsed) {
    throw new Error('Unsupported trace shape or log ordering');
  }
  const check = await rpc('eth_getTransactionByHash', [hash]);
  if (check.blockHash !== tx.blockHash || check.transactionIndex !== tx.transactionIndex) {
    throw new Error('Transaction moved during replay');
  }
  return {
    context, receipt: {
      status: trace.error ? 'reverted' : 'success',
      gasUsed: BigInt(trace.gasUsed).toString(),
      logs: (trace.logs ?? []).map(({address, topics, data}: {address:string; topics:string[]; data:string}) =>
        ({address, topics, data})),
    },
    trace: params.collectTrace ? trace : undefined,
  };
}
