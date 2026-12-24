import { describe, expect, it } from "vitest";
import {
  FAIR_SHUFFLE_STORAGE_KEY,
  createFairShuffleSession,
  drawUnbiasedIndex,
  hmacSha256Hex,
  loadFairShuffleSession,
  openFairShuffleSession,
  parseFairShuffleState,
  saveFairShuffleSession,
  sequenceFromSeeds,
  sha256Hex,
  takeNextTrack,
  unbiasedIndexFromHash,
} from "../fairShuffle.ts";
import { PLAYLIST_IDS } from "../playlist.ts";

const SERVER_SEED = "11".repeat(32);
const CLIENT_SEED = "22".repeat(32);

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const data = { ...initial };
  return {
    get length() {
      return Object.keys(data).length;
    },
    clear() {
      for (const key of Object.keys(data)) {
        delete data[key];
      }
    },
    getItem(key: string) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key]! : null;
    },
    key(index: number) {
      return Object.keys(data)[index] ?? null;
    },
    removeItem(key: string) {
      delete data[key];
    },
    setItem(key: string, value: string) {
      data[key] = value;
    },
  };
}

describe("fair shuffle hashes", () => {
  it("locks the SHA-256 commitment of a known seed", async () => {
    expect(await sha256Hex("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
    expect(await sha256Hex(SERVER_SEED)).toBe(
      "3138bb9bc78df27c473ecfd1410f7bd45ebac1f59cf3ff9cfe4db77aab7aedd3",
    );
  });

  it("locks HMAC-SHA256 of a known seed and nonce", async () => {
    const hash = await hmacSha256Hex(SERVER_SEED, `${CLIENT_SEED}:0`);
    expect(hash).toBe("49b67c163e8fef0de31a3b2f9f812a1bc38c315ba7b28bc939b4d9b4add855cf");
    expect(hash).not.toBe(await hmacSha256Hex(SERVER_SEED, `${CLIENT_SEED}:1`));
  });
});

describe("unbiased index", () => {
  it("rejects a uint32 that would bias hash modulo n", () => {
    const n = 3;
    const limit = Math.floor(0x1_0000_0000 / n) * n;
    const rejected = (limit).toString(16).padStart(8, "0");
    const accepted = (limit - 1).toString(16).padStart(8, "0");
    const rejectHash = `${rejected}${"ff".repeat(28)}`;
    const acceptHash = `${accepted}${"00".repeat(28)}`;
    expect(unbiasedIndexFromHash(rejectHash, n)).toBeNull();
    expect(unbiasedIndexFromHash(acceptHash, n)).toBe((limit - 1) % n);
  });

  it("maps accepted draws onto every slot for a small n", () => {
    const seen = new Set<number>();
    for (let value = 0; value < 30; value++) {
      const hash = `${value.toString(16).padStart(8, "0")}${"00".repeat(28)}`;
      const index = unbiasedIndexFromHash(hash, 3);
      expect(index).not.toBeNull();
      seen.add(index!);
    }
    expect([...seen].sort()).toEqual([0, 1, 2]);
  });

  it("advances the nonce until a sample is accepted", async () => {
    const draw = await drawUnbiasedIndex(SERVER_SEED, CLIENT_SEED, 0, 3);
    expect(draw.index).toBeGreaterThanOrEqual(0);
    expect(draw.index).toBeLessThan(3);
    expect(draw.nonce).toBeGreaterThan(0);
  });
});

describe("bag shuffle", () => {
  it("deals a permutation of the catalog before any repeat", async () => {
    const catalogSize = PLAYLIST_IDS.length;
    const firstCycle = await sequenceFromSeeds(SERVER_SEED, CLIENT_SEED, PLAYLIST_IDS, catalogSize);
    expect(firstCycle).toHaveLength(catalogSize);
    expect(new Set(firstCycle).size).toBe(catalogSize);
    expect([...firstCycle].sort()).toEqual([...PLAYLIST_IDS].sort());
    const secondCycle = await sequenceFromSeeds(
      SERVER_SEED,
      CLIENT_SEED,
      PLAYLIST_IDS,
      catalogSize * 2,
    );
    expect(secondCycle.slice(0, catalogSize)).toEqual(firstCycle);
    expect(new Set(secondCycle.slice(catalogSize)).size).toBe(catalogSize);
  });

  it("rebuilds the same order from the same seeds", async () => {
    const left = await sequenceFromSeeds(SERVER_SEED, CLIENT_SEED, PLAYLIST_IDS, 15);
    const right = await sequenceFromSeeds(SERVER_SEED, CLIENT_SEED, PLAYLIST_IDS, 15);
    expect(left).toEqual(right);
    const other = await sequenceFromSeeds(CLIENT_SEED, SERVER_SEED, PLAYLIST_IDS, 15);
    expect(other).not.toEqual(left);
  });

  it("refills the bag only after the last remaining track", async () => {
    let state = await createFairShuffleSession(["a", "b", "c"]);
    const seen = [state.currentId];
    expect(state.bag).toHaveLength(2);
    state = await takeNextTrack(state, ["a", "b", "c"]);
    seen.push(state.currentId);
    state = await takeNextTrack(state, ["a", "b", "c"]);
    seen.push(state.currentId);
    expect(new Set(seen).size).toBe(3);
    expect(state.bag).toHaveLength(0);
    state = await takeNextTrack(state, ["a", "b", "c"]);
    expect(["a", "b", "c"]).toContain(state.currentId);
    expect(state.bag).toHaveLength(2);
  });
});

describe("fair shuffle storage", () => {
  it("starts a new committed session when the store is missing", async () => {
    const storage = memoryStorage();
    expect(await loadFairShuffleSession(storage, PLAYLIST_IDS)).toBeNull();
    const opened = await openFairShuffleSession(storage, PLAYLIST_IDS);
    expect(opened.commitment).toBe(await sha256Hex(opened.serverSeed));
    expect(PLAYLIST_IDS).toContain(opened.currentId);
    expect(storage.getItem(FAIR_SHUFFLE_STORAGE_KEY)).toBeTruthy();
  });

  it("continues a stored committed sequence", async () => {
    const storage = memoryStorage();
    const created = await createFairShuffleSession(PLAYLIST_IDS);
    saveFairShuffleSession(storage, created);
    const loaded = await loadFairShuffleSession(storage, PLAYLIST_IDS);
    expect(loaded).toEqual(created);
    const opened = await openFairShuffleSession(storage, PLAYLIST_IDS);
    expect(opened).toEqual(created);
  });

  it("throws when the store is corrupt", async () => {
    await expect(parseFairShuffleState("{", PLAYLIST_IDS)).rejects.toThrow(/not JSON/);
    await expect(
      parseFairShuffleState(
        JSON.stringify({
          serverSeed: SERVER_SEED,
          clientSeed: CLIENT_SEED,
          commitment: "00".repeat(32),
          nonce: 1,
          bag: PLAYLIST_IDS.slice(1),
          currentId: PLAYLIST_IDS[0],
        }),
        PLAYLIST_IDS,
      ),
    ).rejects.toThrow(/commitment/);
  });

  it("starts a new committed session after a corrupt store", async () => {
    const storage = memoryStorage({ [FAIR_SHUFFLE_STORAGE_KEY]: "{not-json" });
    const opened = await openFairShuffleSession(storage, PLAYLIST_IDS);
    expect(opened.commitment).toBe(await sha256Hex(opened.serverSeed));
    const restored = await parseFairShuffleState(
      storage.getItem(FAIR_SHUFFLE_STORAGE_KEY)!,
      PLAYLIST_IDS,
    );
    expect(restored.currentId).toBe(opened.currentId);
  });
});
