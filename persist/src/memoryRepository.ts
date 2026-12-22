import type { MatchRepository, StoredRecord } from "./types.ts";

export class MemoryMatchRepository<T extends StoredRecord> implements MatchRepository<T> {
  private readonly records = new Map<string, T>();

  async list(): Promise<T[]> {
    return [...this.records.values()].sort((left, right) => right.updatedAt - left.updatedAt);
  }

  async load(id: string): Promise<T | null> {
    const record = this.records.get(id);
    return record ? structuredClone(record) : null;
  }

  async save(record: T): Promise<void> {
    this.records.set(record.id, structuredClone(record));
  }

  async remove(id: string): Promise<void> {
    this.records.delete(id);
  }
}
