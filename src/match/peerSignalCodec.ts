export type PeerSignalEnvelope =
  | { v: 1; kind: "hello" }
  | { v: 1; kind: "sdp"; type: "offer" | "answer"; sdp: string }
  | {
      v: 1;
      kind: "ice";
      candidate: string;
      sdpMid: string | null;
      sdpMLineIndex: number | null;
    };

export function encodePeerSignal(envelope: PeerSignalEnvelope): string {
  return JSON.stringify(envelope);
}

export function parsePeerSignal(payload: string): PeerSignalEnvelope {
  let parsed: unknown;
  try {
    parsed = JSON.parse(payload) as unknown;
  } catch {
    throw new Error("peer signal is not JSON");
  }
  if (!parsed || typeof parsed !== "object") {
    throw new Error("peer signal must be an object");
  }
  const record = parsed as Record<string, unknown>;
  if (record.v !== 1) {
    throw new Error("peer signal version is invalid");
  }
  const kind = record.kind;
  if (kind === "hello") {
    return { v: 1, kind: "hello" };
  }
  if (kind === "sdp") {
    const type = record.type;
    if (type !== "offer" && type !== "answer") {
      throw new Error("peer signal sdp type is invalid");
    }
    if (typeof record.sdp !== "string" || record.sdp.length === 0) {
      throw new Error("peer signal sdp is invalid");
    }
    return { v: 1, kind: "sdp", type, sdp: record.sdp };
  }
  if (kind === "ice") {
    if (typeof record.candidate !== "string" || record.candidate.length === 0) {
      throw new Error("peer signal ice candidate is invalid");
    }
    const sdpMid = record.sdpMid;
    const sdpMLineIndex = record.sdpMLineIndex;
    if (sdpMid !== null && typeof sdpMid !== "string") {
      throw new Error("peer signal sdpMid is invalid");
    }
    if (
      sdpMLineIndex !== null &&
      (typeof sdpMLineIndex !== "number" || !Number.isInteger(sdpMLineIndex))
    ) {
      throw new Error("peer signal sdpMLineIndex is invalid");
    }
    return {
      v: 1,
      kind: "ice",
      candidate: record.candidate,
      sdpMid: sdpMid ?? null,
      sdpMLineIndex: sdpMLineIndex ?? null,
    };
  }
  throw new Error("peer signal kind is invalid");
}