import { encodeAbiParameters, encodeEventTopics, parseAbiItem } from 'viem';
import type { PinnedExecution, ReplayProvider, ExecutionResult } from './types.ts';

const abi = [parseAbiItem('event Transfer(address indexed from, address indexed to, uint256 value)')];

// Only for deterministic fixture tests. No network access, balances or settlement.
export class SyntheticReplayProvider implements ReplayProvider {
  supports(chainId: string) { return chainId === '31337'; }

  async replay({input}: PinnedExecution): Promise<ExecutionResult> {
    const cfg = input.config;
    if (!this.supports(input.chainId) || cfg?.source !== 'synthetic' || !Array.isArray(cfg.transactions)
      || typeof cfg.timestamp !== 'string' || !Number.isSafeInteger(cfg.blockNumber)
      || !Number.isSafeInteger(cfg.transactionIndex) || !Number.isSafeInteger(cfg.openingBalanceMinor)) {
      throw new Error('An ordered synthetic block with pinned time and opening state is required');
    }
    const txs = cfg.transactions;
    const index = Number(cfg.transactionIndex);
    const target = txs[index];
    if (target?.hash !== input.target.hash || target?.from !== cfg.sender
      || new Set(txs.map(tx => tx.hash)).size !== txs.length) throw new Error('Wrong target, sender or order');
    let balance = BigInt(Number(cfg.openingBalanceMinor));
    let success = false;
    for (const tx of txs.slice(0, index + 1)) {
      if (tx.from !== cfg.sender || !/^[1-9]\d*$/.test(tx.amountMinor)) throw new Error('Bad fixture');
      const amount = BigInt(tx.amountMinor);
      success = amount <= balance;
      if (success) balance -= amount;
    }
    const logs = success && target.token ? [{
      address: target.token,
      topics: encodeEventTopics({ abi, eventName: 'Transfer', args: {from: target.from, to: target.to} }) as string[],
      data: encodeAbiParameters([{type: 'uint256'}], [BigInt(target.amountMinor)]),
    }] : [];
    return {
      version: input.version, chainId: input.chainId, target: input.target,
      context: {sender: target.from, transactionIndex: index, blockNumber: Number(cfg.blockNumber), timestamp: cfg.timestamp},
      receipt: {status: success ? 'success' : 'reverted', gasUsed: target.token ? '65000' : '21000', logs},
      executedAt: cfg.timestamp,
    };
  }
}
