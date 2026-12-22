import type { MatchRepository, StoredRecord } from "./types.ts";

const DEFAULT_DB = "tensorchess";
const STORE = "matches";
const VERSION = 1;

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB request failed"));
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("IndexedDB transaction failed"));
    tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted"));
  });
}

export class IndexedDbMatchRepository<T extends StoredRecord> implements MatchRepository<T> {
  private readonly dbName: string;
  private dbPromise: Promise<IDBDatabase> | null = null;

  constructor(dbName = DEFAULT_DB) {
    this.dbName = dbName;
  }

  async ready(): Promise<void> {
    await this.open();
  }

  async list(): Promise<T[]> {
    const db = await this.open();
    const tx = db.transaction(STORE, "readonly");
    const records = await requestToPromise(tx.objectStore(STORE).getAll() as IDBRequest<T[]>);
    await transactionDone(tx);
    return records.sort((left, right) => right.updatedAt - left.updatedAt);
  }

  async load(id: string): Promise<T | null> {
    const db = await this.open();
    const tx = db.transaction(STORE, "readonly");
    const record = await requestToPromise(tx.objectStore(STORE).get(id) as IDBRequest<T | undefined>);
    await transactionDone(tx);
    return record ?? null;
  }

  async save(record: T): Promise<void> {
    const db = await this.open();
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(record);
    await transactionDone(tx);
  }

  async remove(id: string): Promise<void> {
    const db = await this.open();
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
    await transactionDone(tx);
  }

  private open(): Promise<IDBDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = new Promise((resolve, reject) => {
        if (typeof indexedDB === "undefined") {
          reject(new Error("IndexedDB is not available"));
          return;
        }
        const request = indexedDB.open(this.dbName, VERSION);
        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains(STORE)) {
            const store = db.createObjectStore(STORE, { keyPath: "id" });
            store.createIndex("updatedAt", "updatedAt");
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error("IndexedDB open failed"));
      });
    }
    return this.dbPromise;
  }
}
