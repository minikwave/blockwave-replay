import fs from 'fs/promises';
import path from 'path';
import type { PinProvider, PinnedExecution, ExecutionInput, ExecutionResult } from './types.ts';

export class FilePinProvider implements PinProvider {
  constructor(private baseDir: string) {}

  private getPath(id: string) {
    return path.join(this.baseDir, `${id}.json`);
  }

  async pin(input: ExecutionInput, expected?: ExecutionResult): Promise<PinnedExecution> {
    const id = `${input.chainId}-${input.target.hash.slice(0, 10)}-${Date.now()}`;
    const pinned: PinnedExecution = {
      id,
      input,
      expected,
      pinnedAt: new Date().toISOString(),
    };

    await fs.mkdir(this.baseDir, { recursive: true });
    await fs.writeFile(this.getPath(id), JSON.stringify(pinned, null, 2));
    return pinned;
  }

  async get(id: string): Promise<PinnedExecution | null> {
    try {
      const data = await fs.readFile(this.getPath(id), 'utf-8');
      return JSON.parse(data);
    } catch {
      return null;
    }
  }

  async list(): Promise<PinnedExecution[]> {
    try {
      const files = await fs.readdir(this.baseDir);
      const results = await Promise.all(
        files.filter(f => f.endsWith('.json')).map(f => this.get(f.replace('.json', '')))
      );
      return results.filter(Boolean) as PinnedExecution[];
    } catch {
      return [];
    }
  }
}
