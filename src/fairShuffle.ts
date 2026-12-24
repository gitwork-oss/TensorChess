export const FAIR_SHUFFLE_STORAGE_KEY = "tensorchess.bgm.fair";
export const SEED_BYTE_LENGTH = 32;
const HEX_SEED = /^[0-9a-f]{64}$/;

export type FairShuffleState = {
  serverSeed: string;
  clientSeed: string;
  commitment: string;
  nonce: number;
  bag: string[];
  currentId: string;
};

export type FairShuffleStorage = Pick<Storage, "getItem" | "setItem">;

function bytesToHex(bytes: Uint8Array): string {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  if (hex.length % 2 !== 0 || !/^[0-9a-f]+$/.test(hex)) {
    throw new Error("hex value is invalid");
  }
  const bytes = new Uint8Array(new ArrayBuffer(hex.length / 2));
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function randomSeedHex(): string {
  const bytes = new Uint8Array(new ArrayBuffer(SEED_BYTE_LENGTH));
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

async function digestHex(algorithm: AlgorithmIdentifier, data: BufferSource): Promise<string> {
  const digest = await crypto.subtle.digest(algorithm, data);
  return bytesToHex(new Uint8Array(digest));
}

export async function sha256Hex(value: string): Promise<string> {
  return digestHex("SHA-256", new TextEncoder().encode(value));
}

export async function hmacSha256Hex(serverSeedHex: string, message: string): Promise<string> {
  if (!HEX_SEED.test(serverSeedHex)) {
    throw new Error("server seed must be 32 bytes of hex");
  }
  const key = await crypto.subtle.importKey(
    "raw",
    hexToBytes(serverSeedHex),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return bytesToHex(new Uint8Array(signature));
}

export function unbiasedIndexFromHash(hashHex: string, n: number): number | null {
  if (!Number.isInteger(n) || n < 1) {
    throw new Error(`invalid draw size: ${n}`);
  }
  if (hashHex.length !== 64 || !/^[0-9a-f]+$/.test(hashHex)) {
    throw new Error("draw hash must be 32 bytes of hex");
  }
  const range = 0x1_0000_0000;
  const limit = Math.floor(range / n) * n;
  for (let offset = 0; offset <= 28; offset += 4) {
    const value = Number.parseInt(hashHex.slice(offset * 2, offset * 2 + 8), 16);
    if (value < limit) {
      return value % n;
    }
  }
  return null;
}

export async function drawUnbiasedIndex(
  serverSeed: string,
  clientSeed: string,
  nonce: number,
  n: number,
): Promise<{ index: number; nonce: number }> {
  if (!Number.isInteger(nonce) || nonce < 0) {
    throw new Error(`invalid nonce: ${nonce}`);
  }
  let nextNonce = nonce;
  for (let attempt = 0; attempt < 1024; attempt++) {
    const hash = await hmacSha256Hex(serverSeed, `${clientSeed}:${nextNonce}`);
    nextNonce += 1;
    const index = unbiasedIndexFromHash(hash, n);
    if (index !== null) {
      return { index, nonce: nextNonce };
    }
  }
  throw new Error("unbiased draw exhausted rejection samples");
}

function assertTrackIds(trackIds: readonly string[]): void {
  if (trackIds.length < 1) {
    throw new Error("playlist must contain at least one track");
  }
  if (new Set(trackIds).size !== trackIds.length) {
    throw new Error("playlist track ids must be unique");
  }
}

function assertKnownIds(ids: readonly string[], trackIds: readonly string[], label: string): void {
  const known = new Set(trackIds);
  for (const id of ids) {
    if (!known.has(id)) {
      throw new Error(`${label} contains unknown track: ${id}`);
    }
  }
}

export async function createFairShuffleSession(
  trackIds: readonly string[],
): Promise<FairShuffleState> {
  assertTrackIds(trackIds);
  const serverSeed = randomSeedHex();
  const clientSeed = randomSeedHex();
  const commitment = await sha256Hex(serverSeed);
  return takeNextTrack(
    {
      serverSeed,
      clientSeed,
      commitment,
      nonce: 0,
      bag: [...trackIds],
      currentId: "",
    },
    trackIds,
  );
}

export async function takeNextTrack(
  state: FairShuffleState,
  trackIds: readonly string[],
): Promise<FairShuffleState> {
  assertTrackIds(trackIds);
  const bag = state.bag.length === 0 ? [...trackIds] : [...state.bag];
  assertKnownIds(bag, trackIds, "shuffle bag");
  if (new Set(bag).size !== bag.length) {
    throw new Error("shuffle bag has duplicate tracks");
  }
  const draw = await drawUnbiasedIndex(state.serverSeed, state.clientSeed, state.nonce, bag.length);
  const currentId = bag[draw.index];
  if (!currentId) {
    throw new Error("shuffle draw missed the bag");
  }
  bag.splice(draw.index, 1);
  return {
    ...state,
    nonce: draw.nonce,
    bag,
    currentId,
  };
}

export async function sequenceFromSeeds(
  serverSeed: string,
  clientSeed: string,
  trackIds: readonly string[],
  count: number,
): Promise<string[]> {
  if (!HEX_SEED.test(serverSeed) || !HEX_SEED.test(clientSeed)) {
    throw new Error("seeds must be 32 bytes of hex");
  }
  if (!Number.isInteger(count) || count < 1) {
    throw new Error(`invalid sequence length: ${count}`);
  }
  let state: FairShuffleState = {
    serverSeed,
    clientSeed,
    commitment: await sha256Hex(serverSeed),
    nonce: 0,
    bag: [...trackIds],
    currentId: "",
  };
  const order: string[] = [];
  for (let i = 0; i < count; i++) {
    state = await takeNextTrack(state, trackIds);
    order.push(state.currentId);
  }
  return order;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function parseFairShuffleState(
  raw: string,
  trackIds: readonly string[],
): Promise<FairShuffleState> {
  assertTrackIds(trackIds);
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    throw new Error("fair shuffle store is not JSON");
  }
  if (!isRecord(parsed)) {
    throw new Error("fair shuffle store is not an object");
  }
  const serverSeed = parsed.serverSeed;
  const clientSeed = parsed.clientSeed;
  const commitment = parsed.commitment;
  const nonce = parsed.nonce;
  const bag = parsed.bag;
  const currentId = parsed.currentId;
  if (typeof serverSeed !== "string" || !HEX_SEED.test(serverSeed)) {
    throw new Error("fair shuffle server seed is invalid");
  }
  if (typeof clientSeed !== "string" || !HEX_SEED.test(clientSeed)) {
    throw new Error("fair shuffle client seed is invalid");
  }
  if (typeof commitment !== "string" || commitment !== (await sha256Hex(serverSeed))) {
    throw new Error("fair shuffle commitment does not match the server seed");
  }
  if (typeof nonce !== "number" || !Number.isInteger(nonce) || nonce < 0) {
    throw new Error("fair shuffle nonce is invalid");
  }
  if (!Array.isArray(bag) || bag.some((id) => typeof id !== "string")) {
    throw new Error("fair shuffle bag is invalid");
  }
  const bagIds = bag as string[];
  assertKnownIds(bagIds, trackIds, "shuffle bag");
  if (new Set(bagIds).size !== bagIds.length) {
    throw new Error("shuffle bag has duplicate tracks");
  }
  if (typeof currentId !== "string" || !trackIds.includes(currentId)) {
    throw new Error("fair shuffle current track is invalid");
  }
  if (bagIds.includes(currentId)) {
    throw new Error("current track is still in the shuffle bag");
  }
  return {
    serverSeed,
    clientSeed,
    commitment,
    nonce,
    bag: bagIds,
    currentId,
  };
}

export async function loadFairShuffleSession(
  storage: FairShuffleStorage,
  trackIds: readonly string[],
): Promise<FairShuffleState | null> {
  const raw = storage.getItem(FAIR_SHUFFLE_STORAGE_KEY);
  if (raw === null) {
    return null;
  }
  return parseFairShuffleState(raw, trackIds);
}

export function saveFairShuffleSession(storage: FairShuffleStorage, state: FairShuffleState): void {
  storage.setItem(FAIR_SHUFFLE_STORAGE_KEY, JSON.stringify(state));
}

export async function openFairShuffleSession(
  storage: FairShuffleStorage,
  trackIds: readonly string[],
): Promise<FairShuffleState> {
  try {
    const loaded = await loadFairShuffleSession(storage, trackIds);
    if (loaded) {
      return loaded;
    }
  } catch (error) {
    console.error(error);
  }
  const created = await createFairShuffleSession(trackIds);
  saveFairShuffleSession(storage, created);
  return created;
}
