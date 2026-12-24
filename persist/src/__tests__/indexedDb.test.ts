import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { IndexedDbMatchRepository } from "../indexedDbRepository.ts";

type Sample = { id: string; updatedAt: number; label: string };

type RepoInternals = {
  open: () => Promise<IDBDatabase>;
};

function failingOpenRequest(): IDBOpenDBRequest {
  let onerrorHandler: ((this: IDBOpenDBRequest, ev: Event) => void) | null = null;
  return {
    result: null,
    error: null,
    onsuccess: null,
    get onerror() {
      return onerrorHandler;
    },
    set onerror(handler) {
      onerrorHandler = handler;
      handler?.call(this as IDBOpenDBRequest, new Event("error"));
    },
    onupgradeneeded: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  } as unknown as IDBOpenDBRequest;
}

function failingStoreRequest(): IDBRequest {
  let onerrorHandler: ((this: IDBRequest, ev: Event) => void) | null = null;
  const request = {
    result: undefined,
    error: null,
    onsuccess: null,
    get onerror() {
      return onerrorHandler;
    },
    set onerror(handler) {
      onerrorHandler = handler;
      handler?.call(request, new Event("error"));
    },
  } as IDBRequest;
  return request;
}

function succeedingStoreRequest<T>(result: T): IDBRequest<T> {
  let onsuccessHandler: ((this: IDBRequest<T>, ev: Event) => void) | null = null;
  const request = {
    result,
    error: null,
    get onsuccess() {
      return onsuccessHandler;
    },
    set onsuccess(handler) {
      onsuccessHandler = handler;
      handler?.call(request, new Event("success"));
    },
    onerror: null,
  } as IDBRequest<T>;
  return request;
}

function failingTransaction(): IDBTransaction {
  let onerrorHandler: ((this: IDBTransaction, ev: Event) => void) | null = null;
  const tx = {
    objectStore: () => ({
      getAll: () => failingStoreRequest(),
      get: () => failingStoreRequest(),
      put: () => failingStoreRequest(),
      delete: () => failingStoreRequest(),
    }),
    oncomplete: null,
    get onerror() {
      return onerrorHandler;
    },
    set onerror(handler) {
      onerrorHandler = handler;
      handler?.call(tx, new Event("error"));
    },
    onabort: null,
  } as unknown as IDBTransaction;
  return tx;
}

function abortingTransaction(): IDBTransaction {
  let onabortHandler: ((this: IDBTransaction, ev: Event) => void) | null = null;
  const tx = {
    objectStore: () => ({
      getAll: () => succeedingStoreRequest<Sample[]>([]),
    }),
    oncomplete: null,
    onerror: null,
    get onabort() {
      return onabortHandler;
    },
    set onabort(handler) {
      onabortHandler = handler;
      handler?.call(tx, new Event("abort"));
    },
  } as unknown as IDBTransaction;
  return tx;
}

describe("IndexedDbMatchRepository", () => {
  const dbName = `tensorchess-test-${Math.random().toString(36).slice(2)}`;

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("saves, lists newest first, loads, and removes records", async () => {
    const repo = new IndexedDbMatchRepository<Sample>(dbName);
    await repo.ready();
    await repo.save({ id: "a", updatedAt: 1, label: "first" });
    await repo.save({ id: "b", updatedAt: 2, label: "second" });

    expect((await repo.list()).map((record) => record.id)).toEqual(["b", "a"]);
    expect(await repo.load("a")).toEqual({ id: "a", updatedAt: 1, label: "first" });
    expect(await repo.load("missing")).toBeNull();

    await repo.remove("a");
    expect(await repo.load("a")).toBeNull();
  });

  it("reuses one open connection", async () => {
    const repo = new IndexedDbMatchRepository<Sample>(dbName);
    await repo.ready();
    await repo.save({ id: "c", updatedAt: 3, label: "third" });
    expect(await repo.load("c")).not.toBeNull();
  });

  it("rejects when IndexedDB is unavailable", async () => {
    vi.stubGlobal("indexedDB", undefined);
    const repo = new IndexedDbMatchRepository<Sample>("tensorchess-unavailable");
    await expect(repo.ready()).rejects.toThrow(/IndexedDB is not available/);
  });

  it("rejects failed open, read, write, and transaction paths", async () => {
    vi.spyOn(indexedDB, "open").mockImplementation(() => failingOpenRequest());
    const closedRepo = new IndexedDbMatchRepository<Sample>("tensorchess-open-fail");
    await expect(closedRepo.ready()).rejects.toThrow(/IndexedDB open failed/);
    vi.mocked(indexedDB.open).mockRestore();

    const repo = new IndexedDbMatchRepository<Sample>(dbName);
    await repo.ready();
    const internals = repo as unknown as RepoInternals;
    const db = await internals.open();

    vi.spyOn(db, "transaction").mockImplementation(() => failingTransaction());

    await expect(repo.list()).rejects.toThrow(/IndexedDB request failed/);
    await expect(repo.load("a")).rejects.toThrow(/IndexedDB request failed/);
    await expect(repo.save({ id: "z", updatedAt: 1, label: "z" })).rejects.toThrow(/IndexedDB/);
    await expect(repo.remove("z")).rejects.toThrow(/IndexedDB/);

    vi.spyOn(db, "transaction").mockImplementation(() => abortingTransaction());

    await expect(repo.list()).rejects.toThrow(/IndexedDB transaction aborted/);
  });

  it("keeps an existing object store when the database version advances", async () => {
    const upgradeName = `tensorchess-upgrade-${Math.random().toString(36).slice(2)}`;
    const repo = new IndexedDbMatchRepository<Sample>(upgradeName);
    await repo.ready();
    const firstDb = await (repo as unknown as RepoInternals).open();
    firstDb.close();
    (repo as unknown as { dbPromise: Promise<IDBDatabase> | null }).dbPromise = null;

    const reopened = new IndexedDbMatchRepository<Sample>(upgradeName);
    const realOpen = indexedDB.open.bind(indexedDB);
    vi.spyOn(indexedDB, "open").mockImplementation((name) => realOpen(name as string, 2));
    await reopened.ready();
    vi.mocked(indexedDB.open).mockRestore();

    await reopened.save({ id: "u", updatedAt: 9, label: "upgraded" });
    expect(await reopened.load("u")).not.toBeNull();
  });
});