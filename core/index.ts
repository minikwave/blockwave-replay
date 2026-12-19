import { PinProvider, ReplayProvider, DiffProvider, ExecutionInput, ExecutionResult, DiffResult, PinnedExecution } from './types';

export class BlockwaveReplay {
  constructor(
    private pinProvider: PinProvider,
    private replayProvider: ReplayProvider,
    private diffProvider: DiffProvider
  ) {}

  async verify(input: ExecutionInput, expected: ExecutionResult): Promise<DiffResult> {
    const pinned = await this.pinProvider.pin(input, expected);
    const actual = await this.replayProvider.replay(pinned);
    return this.diffProvider.compare(expected, actual);
  }

  async reverify(pinId: string): Promise<DiffResult | null> {
    const pinned = await this.pinProvider.get(pinId);
    if (!pinned || !pinned.expected) return null;

    const actual = await this.replayProvider.replay(pinned);
    return this.diffProvider.compare(pinned.expected, actual);
  }
}

export * from './types';
