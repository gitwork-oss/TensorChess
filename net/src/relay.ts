import {
  COPY,
  apply,
  createGame,
  type Command,
  type GameState,
  type PlayerId,
} from "../../engine/src/index.ts";
import {
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  isRoomCode,
  normalizeRoomCode,
  type ClientMessage,
  type ServerMessage,
} from "./protocol.ts";

export type RelayClientId = string;

export type RelayOutbound = {
  clientId: RelayClientId;
  message: ServerMessage;
};

type SeatBinding = {
  roomCode: string;
  seat: PlayerId;
};

type Room = {
  code: string;
  hostId: RelayClientId;
  guestId: RelayClientId | null;
  seats: Record<PlayerId, string>;
  state: GameState;
  history: Command[];
};

function cleanName(value: string, fallback: string): string {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed.slice(0, 24) : fallback;
}

function randomCode(): string {
  if (ROOM_CODE_ALPHABET.length === 0) {
    throw new Error("room code alphabet is empty");
  }
  const bytes = new Uint8Array(ROOM_CODE_LENGTH);
  crypto.getRandomValues(bytes);
  let code = "";
  for (const byte of bytes) {
    const pick = byte % ROOM_CODE_ALPHABET.length;
    const char = ROOM_CODE_ALPHABET[pick];
    if (!char) {
      throw new Error("room code alphabet is empty");
    }
    code += char;
  }
  return code;
}

export class LanRelay {
  private readonly rooms = new Map<string, Room>();
  private readonly clients = new Map<RelayClientId, SeatBinding>();

  handle(clientId: RelayClientId, message: ClientMessage): RelayOutbound[] {
    if (message.type === "create") {
      return this.create(clientId, message.name);
    }
    if (message.type === "join") {
      return this.join(clientId, message.code, message.name);
    }
    if (message.type === "command") {
      return this.command(clientId, message.command);
    }
    if (message.type === "peerSignal") {
      return this.peerSignal(clientId, message.payload);
    }
    return this.leave(clientId);
  }

  create(clientId: RelayClientId, name: string): RelayOutbound[] {
    if (this.clients.has(clientId)) {
      return this.error(clientId, "This device is already in a room");
    }
    const code = this.allocateCode();
    const seats = {
      white: cleanName(name, COPY.players.white),
      black: COPY.players.black,
    };
    const room: Room = {
      code,
      hostId: clientId,
      guestId: null,
      seats,
      state: createGame(),
      history: [],
    };
    this.rooms.set(code, room);
    this.clients.set(clientId, { roomCode: code, seat: "white" });
    return [
      {
        clientId,
        message: {
          type: "created",
          code,
          seat: "white",
          seats: { ...seats },
          state: structuredClone(room.state),
          history: structuredClone(room.history),
        },
      },
    ];
  }

  join(clientId: RelayClientId, rawCode: string, name: string): RelayOutbound[] {
    if (this.clients.has(clientId)) {
      return this.error(clientId, "This device is already in a room");
    }
    const code = normalizeRoomCode(rawCode);
    if (!isRoomCode(code)) {
      return this.error(clientId, "Room code is invalid");
    }
    const room = this.rooms.get(code);
    if (!room) {
      return this.error(clientId, "Room was not found");
    }
    if (room.guestId) {
      return this.error(clientId, "Room is already full");
    }
    room.guestId = clientId;
    room.seats = {
      ...room.seats,
      black: cleanName(name, COPY.players.black),
    };
    this.clients.set(clientId, { roomCode: code, seat: "black" });
    const seats = { ...room.seats };
    const state = structuredClone(room.state);
    const history = structuredClone(room.history);
    return [
      {
        clientId,
        message: {
          type: "joined",
          code,
          seat: "black",
          seats,
          state,
          history,
        },
      },
      {
        clientId: room.hostId,
        message: {
          type: "ready",
          seats,
          state: structuredClone(room.state),
          history: structuredClone(room.history),
        },
      },
    ];
  }

  peerSignal(clientId: RelayClientId, payload: string): RelayOutbound[] {
    const binding = this.clients.get(clientId);
    if (!binding) {
      return this.error(clientId, "This device is not in a room");
    }
    const room = this.rooms.get(binding.roomCode);
    if (!room) {
      return this.error(clientId, "Room was not found");
    }
    if (!room.guestId) {
      return this.error(clientId, "The contest has not started");
    }
    const peerId = clientId === room.hostId ? room.guestId : room.hostId;
    if (!peerId) {
      return this.error(clientId, "The contest has not started");
    }
    return [{ clientId: peerId, message: { type: "peerSignal", payload } }];
  }

  command(clientId: RelayClientId, command: Command): RelayOutbound[] {
    const binding = this.clients.get(clientId);
    if (!binding) {
      return this.error(clientId, "This device is not in a room");
    }
    const room = this.rooms.get(binding.roomCode);
    if (!room) {
      return this.error(clientId, "Room was not found");
    }
    if (!room.guestId) {
      return this.error(clientId, "The contest has not started");
    }
    if (room.state.current !== binding.seat) {
      return this.error(clientId, "It is not this seat's turn");
    }
    try {
      room.state = apply(room.state, command);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Illegal command";
      return this.error(clientId, message);
    }
    room.history = [...room.history, command];
    const state = structuredClone(room.state);
    const history = structuredClone(room.history);
    const outbound: RelayOutbound[] = [
      { clientId: room.hostId, message: { type: "state", state, history } },
    ];
    if (room.guestId) {
      outbound.push({
        clientId: room.guestId,
        message: {
          type: "state",
          state: structuredClone(room.state),
          history: structuredClone(room.history),
        },
      });
    }
    return outbound;
  }

  leave(clientId: RelayClientId): RelayOutbound[] {
    const binding = this.clients.get(clientId);
    if (!binding) {
      return [];
    }
    this.clients.delete(clientId);
    const room = this.rooms.get(binding.roomCode);
    if (!room) {
      return [];
    }
    const peerId = binding.seat === "white" ? room.guestId : room.hostId;
    this.rooms.delete(room.code);
    if (room.hostId !== clientId) {
      this.clients.delete(room.hostId);
    }
    if (room.guestId && room.guestId !== clientId) {
      this.clients.delete(room.guestId);
    }
    if (!peerId) {
      return [];
    }
    return [{ clientId: peerId, message: { type: "peerLeft" } }];
  }

  roomCount(): number {
    return this.rooms.size;
  }

  private allocateCode(): string {
    for (let attempt = 0; attempt < 32; attempt += 1) {
      const code = randomCode();
      if (!this.rooms.has(code)) {
        return code;
      }
    }
    throw new Error("Could not allocate a room code");
  }

  private error(clientId: RelayClientId, message: string): RelayOutbound[] {
    return [{ clientId, message: { type: "error", message } }];
  }
}
