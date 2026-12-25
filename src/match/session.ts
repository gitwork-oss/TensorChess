import { COPY, apply, createGame, type Command, type PlayerId } from "../../engine/src/index.ts";
import { assertCpuDifficulty, type CpuDifficulty } from "../sim/cpuPolicy.ts";
import type { MatchRepository } from "../../persist/src/index.ts";
import type { LocalMatch, SessionSnapshot, SessionView } from "./types.ts";

function isSavedLocalMode(mode: LocalMatch["mode"]): boolean {
  return mode === "simulation" || mode === "cpu";
}

function assertHumanSeat(seat: PlayerId): PlayerId {
  if (seat === "white" || seat === "black") {
    return seat;
  }
  throw new Error(`unknown player seat: ${seat}`);
}

type Listener = (snapshot: SessionSnapshot) => void;

export class LocalMatchSession {
  private readonly repo: MatchRepository<LocalMatch>;
  private readonly listeners = new Set<Listener>();
  private match: LocalMatch | null = null;
  private saved: LocalMatch[] = [];
  private view: SessionView = "lobby";

  constructor(repo: MatchRepository<LocalMatch>) {
    this.repo = repo;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  snapshot(): SessionSnapshot {
    return {
      view: this.view,
      match: this.match ? structuredClone(this.match) : null,
      saved: structuredClone(this.saved),
      lan: null,
      notice: null,
    };
  }

  async refreshLobby(): Promise<void> {
    this.saved = (await this.repo.list()).filter((match) => isSavedLocalMode(match.mode));
    this.view = "lobby";
    this.emit();
  }

  async startSimulation(preferredFace?: number): Promise<void> {
    if (
      preferredFace !== undefined &&
      preferredFace !== 0 &&
      preferredFace !== 1 &&
      preferredFace !== 2 &&
      preferredFace !== 3
    ) {
      throw new Error(`unknown tetrahedron face: ${preferredFace}`);
    }
    const now = Date.now();
    this.match = {
      id: crypto.randomUUID(),
      mode: "simulation",
      seats: { white: COPY.simulation.white, black: COPY.simulation.black },
      state: createGame(),
      history: [],
      createdAt: now,
      updatedAt: now,
      ...(preferredFace === undefined ? {} : { preferredFace }),
    };
    this.view = "play";
    await this.persist();
  }

  async startCpu(humanSeat: PlayerId, difficulty: CpuDifficulty): Promise<void> {
    const seat = assertHumanSeat(humanSeat);
    const cpuDifficulty = assertCpuDifficulty(difficulty);
    const now = Date.now();
    this.match = {
      id: crypto.randomUUID(),
      mode: "cpu",
      humanSeat: seat,
      cpuDifficulty,
      seats: {
        white: COPY.players.white,
        black: COPY.players.black,
      },
      state: createGame(),
      history: [],
      createdAt: now,
      updatedAt: now,
    };
    this.view = "play";
    await this.persist();
  }

  async resume(id: string): Promise<void> {
    const record = await this.repo.load(id);
    if (!record) {
      throw new Error("Saved match was not found");
    }
    if (!isSavedLocalMode(record.mode)) {
      throw new Error("Only oracle and VS CPU contests can be resumed on this device");
    }
    if (record.mode === "cpu" && record.humanSeat !== "white" && record.humanSeat !== "black") {
      throw new Error("VS CPU save is missing the human seat");
    }
    if (record.mode === "cpu" && record.cpuDifficulty !== undefined) {
      assertCpuDifficulty(record.cpuDifficulty);
    }
    this.match = record;
    this.view = "play";
    this.emit();
  }

  async dispatch(command: Command, seat?: PlayerId): Promise<void> {
    if (!this.match || this.view !== "play") {
      throw new Error("No active local match");
    }
    if (seat !== undefined && this.match.state.current !== seat) {
      throw new Error("It is not this seat's turn");
    }
    const state = apply(this.match.state, command);
    this.match = {
      ...this.match,
      state,
      history: [...this.match.history, command],
      updatedAt: Date.now(),
    };
    this.view = "play";
    await this.persist();
  }

  async leaveToLobby(): Promise<void> {
    if (this.match) {
      await this.repo.save(this.match);
    }
    this.match = null;
    await this.refreshLobby();
  }

  async deleteSaved(id: string): Promise<void> {
    await this.repo.remove(id);
    if (this.match?.id === id) {
      this.match = null;
    }
    await this.refreshLobby();
  }

  private async persist(): Promise<void> {
    if (!this.match) {
      return;
    }
    await this.repo.save(this.match);
    this.saved = (await this.repo.list()).filter((match) => isSavedLocalMode(match.mode));
    this.emit();
  }

  private emit(): void {
    const snapshot = this.snapshot();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }
}
