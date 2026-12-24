import { describe, expect, it, vi } from "vitest";
import { IndexedDbMatchRepository, MemoryMatchRepository } from "../../../persist/src/index.ts";
import { createMatchRepository } from "../createRepository.ts";

describe("createMatchRepository", () => {
  it("falls back to memory when IndexedDB is unavailable", async () => {
    vi.spyOn(IndexedDbMatchRepository.prototype, "ready").mockRejectedValueOnce(
      new Error("no indexeddb"),
    );
    const repo = await createMatchRepository();
    expect(repo).toBeInstanceOf(MemoryMatchRepository);
    vi.restoreAllMocks();
  });

  it("returns IndexedDB when ready succeeds", async () => {
    vi.spyOn(IndexedDbMatchRepository.prototype, "ready").mockResolvedValueOnce();
    const repo = await createMatchRepository();
    expect(repo).toBeInstanceOf(IndexedDbMatchRepository);
    vi.restoreAllMocks();
  });
});