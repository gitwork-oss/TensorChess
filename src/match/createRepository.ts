import {
  IndexedDbMatchRepository,
  MemoryMatchRepository,
  type MatchRepository,
} from "../../persist/src/index.ts";
import type { LocalMatch } from "./types.ts";

export async function createMatchRepository(): Promise<MatchRepository<LocalMatch>> {
  try {
    const indexed = new IndexedDbMatchRepository<LocalMatch>();
    await indexed.ready();
    return indexed;
  } catch {
    return new MemoryMatchRepository<LocalMatch>();
  }
}
