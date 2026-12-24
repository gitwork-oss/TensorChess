import { describe, expect, it } from "vitest";
import { MemoryMatchRepository } from "../memoryRepository.ts";

type Sample = { id: string; updatedAt: number; label: string };

describe("MemoryMatchRepository", () => {
  it("saves, lists newest first, and deletes records", async () => {
    const repo = new MemoryMatchRepository<Sample>();
    await repo.save({ id: "a", updatedAt: 1, label: "first" });
    await repo.save({ id: "b", updatedAt: 2, label: "second" });

    expect((await repo.list()).map((record) => record.id)).toEqual(["b", "a"]);
    expect(await repo.load("a")).toEqual({ id: "a", updatedAt: 1, label: "first" });

    await repo.remove("a");
    expect(await repo.load("a")).toBeNull();
    expect(await repo.load("missing")).toBeNull();
  });
});
