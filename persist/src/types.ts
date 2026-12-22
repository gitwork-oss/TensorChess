export type StoredRecord = {
  id: string;
  updatedAt: number;
};

export interface MatchRepository<T extends StoredRecord> {
  list(): Promise<T[]>;
  load(id: string): Promise<T | null>;
  save(record: T): Promise<void>;
  remove(id: string): Promise<void>;
}
