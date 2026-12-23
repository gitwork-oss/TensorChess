import {
  COPY,
  apply,
  createGame,
  type Command,
  type PlayerId,
} from "../../engine/src/index.ts";
import type { MatchRepository } from "../../persist/src/index.ts";
import type { LocalMatch, SessionSnapshot, SessionView } from "./types.ts";

type Listener = (snapshot: SessionSnapshot) => void;

function defaultSeats(): Record<PlayerId, string> {
  return { white: COPY.players.white, black: COPY.players.black };
}

function cleanName(value: string, fallback: string): string {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed.slice(0, 24) : fallback;
}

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
    };
  }

  async refreshLobby(): Promise<void> {
    this.saved = await this.repo.list();
    this.view = "lobby";
    this.emit();
  }

  async startLocal(seats: Partial<Record<PlayerId, string>> = {}): Promise<void> {
    const now = Date.now();
    const names = defaultSeats();
    this.match = {
      id: crypto.randomUUID(),
      mode: "local-2p",
      seats: {
        white: cleanName(seats.white ?? "", names.white),
        black: cleanName(seats.black ?? "", names.black),
      },
      state: createGame(),
      history: [],
      createdAt: now,
      updatedAt: now,
    };
    this.view = "play";
    await this.persist();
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

  async resume(id: string): Promise<void> {
    const record = await this.repo.load(id);
    if (!record) {
      throw new Error("Saved match was not found");
    }
    this.match = record;
    this.view = "play";
    this.emit();
  }

  async dispatch(command: Command): Promise<void> {
    if (!this.match || this.view !== "play") {
      throw new Error("No active local match");
    }
    const previous = this.match.state.current;
    const state = apply(this.match.state, command);
    this.match = {
      ...this.match,
      state,
      history: [...this.match.history, command],
      updatedAt: Date.now(),
    };
    const handoff =
      this.match.mode === "local-2p" && state.phase !== "ended" && state.current !== previous;
    this.view = handoff ? "handoff" : "play";
    await this.persist();
  }

  acknowledgeHandoff(): void {
    if (this.view !== "handoff") {
      return;
    }
    this.view = "play";
    this.emit();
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
    this.saved = await this.repo.list();
    this.emit();
  }

  private emit(): void {
    const snapshot = this.snapshot();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }
}
