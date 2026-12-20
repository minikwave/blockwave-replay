export interface ExecutionInput {
  version: string;
  chainId: string;
  target: {
    type: 'transaction' | 'block';
    hash: string;
  };
  config?: Record<string, unknown>;
}

export interface ExecutionResult {
  version: string;
  chainId: string;
  target: ExecutionInput['target'];
  stateRoot?: string;
  context?: { sender: string; transactionIndex: number; blockNumber: number; timestamp: string };
  receipt?: {
    status: 'success' | 'reverted' | 'pending';
    gasUsed: string;
    logs: Array<{
      address: string;
      topics: string[];
      data: string;
    }>;
  };
  rawLogs?: string;
  executedAt: string;
}

export interface DiffResult {
  matched: boolean;
  differences: Array<{
    field: string;
    expected: unknown;
    actual: unknown;
    severity: 'critical' | 'warning' | 'info';
  }>;
  summary: string;
}

export interface PinOptions {
  includeExpected?: boolean;
}

export interface PinnedExecution {
  id: string;
  input: ExecutionInput;
  expected?: ExecutionResult;
  pinnedAt: string;
  metadata?: Record<string, unknown>;
}

export interface PinProvider {
  pin(input: ExecutionInput, expected?: ExecutionResult, options?: PinOptions): Promise<PinnedExecution>;
  get(id: string): Promise<PinnedExecution | null>;
  list(filter?: { chainId?: string; version?: string }): Promise<PinnedExecution[]>;
}

export interface ReplayOptions {
  timeoutMs?: number;
  collectRawLogs?: boolean;
}

export interface ReplayProvider {
  replay(pinned: PinnedExecution, options?: ReplayOptions): Promise<ExecutionResult>;
  supports(chainId: string): boolean;
}

export interface DiffOptions {
  ignoreFields?: string[];
  criticalFields?: string[];
}

export interface DiffProvider {
  compare(expected: ExecutionResult, actual: ExecutionResult, options?: DiffOptions): DiffResult;
  toReport(diff: DiffResult): string;
}
