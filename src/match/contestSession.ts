import type { Command, PlayerId } from "../../engine/src/index.ts";
import type { CpuDifficulty } from "../sim/cpuPolicy.ts";
import { LanMatchSession } from "./lanSession.ts";
import { LocalMatchSession } from "./session.ts";
import type { SessionSnapshot } from "./types.ts";

type Listener = (snapshot: SessionSnapshot) => void;

export class ContestSession {
  readonly local: LocalMatchSession;
  readonly lan: LanMatchSession;
  private readonly listeners = new Set<Listener>();
  private mode: "local" | "lan" = "local";

  constructor(local: LocalMatchSession, lan: LanMatchSession) {
    this.local = local;
    this.lan = lan;
    this.local.subscribe(() => {
      if (this.mode === "local") {
        this.emit();
      }
    });
    this.lan.subscribe(() => {
      if (this.mode === "lan") {
        this.emit();
      }
    });
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  snapshot(): SessionSnapshot {
    if (this.mode === "lan") {
      const lan = this.lan.snapshot();
      return {
        ...lan,
        saved: this.local.snapshot().saved,
        notice: lan.notice,
      };
    }
    return this.local.snapshot();
  }

  async refreshLobby(): Promise<void> {
    this.mode = "local";
    await this.local.refreshLobby();
  }

  async startSimulation(preferredFace?: number): Promise<void> {
    await this.leaveLanIfNeeded();
    this.mode = "local";
    await this.local.startSimulation(preferredFace);
  }

  async startTutorial(): Promise<void> {
    await this.leaveLanIfNeeded();
    this.mode = "local";
    await this.local.startTutorial();
  }

  async startCpu(humanSeat: PlayerId, difficulty: CpuDifficulty): Promise<void> {
    await this.leaveLanIfNeeded();
    this.mode = "local";
    await this.local.startCpu(humanSeat, difficulty);
  }

  applyTutorialEpilogue(state: Parameters<LocalMatchSession["applyTutorialEpilogue"]>[0], history: Parameters<LocalMatchSession["applyTutorialEpilogue"]>[1]): void {
    this.local.applyTutorialEpilogue(state, history);
  }

  async resume(id: string): Promise<void> {
    await this.leaveLanIfNeeded();
    this.mode = "local";
    await this.local.resume(id);
  }

  async hostLan(name: string, joinUrls: string[]): Promise<void> {
    await this.local.leaveToLobby();
    this.mode = "lan";
    this.lan.setJoinUrls(joinUrls);
    try {
      await this.lan.host(name);
    } catch (error) {
      this.mode = "local";
      throw error;
    }
  }

  async joinLan(code: string, name: string): Promise<void> {
    await this.local.leaveToLobby();
    this.mode = "lan";
    try {
      await this.lan.join(code, name);
    } catch (error) {
      this.mode = "local";
      throw error;
    }
  }

  async dispatch(command: Command): Promise<void> {
    if (this.mode === "lan") {
      await this.lan.dispatch(command);
      return;
    }
    const match = this.local.snapshot().match;
    if (match?.mode === "cpu" || match?.mode === "tutorial") {
      if (match.humanSeat !== "white" && match.humanSeat !== "black") {
        throw new Error("VS CPU match is missing the human seat");
      }
      await this.local.dispatch(command, match.humanSeat);
      return;
    }
    await this.local.dispatch(command);
  }

  async leaveToLobby(): Promise<void> {
    if (this.mode === "lan") {
      await this.lan.leaveToLobby();
      this.mode = "local";
    }
    await this.local.leaveToLobby();
  }

  async deleteSaved(id: string): Promise<void> {
    await this.local.deleteSaved(id);
  }

  private async leaveLanIfNeeded(): Promise<void> {
    if (this.mode === "lan") {
      await this.lan.leaveToLobby();
    }
  }

  private emit(): void {
    const snapshot = this.snapshot();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }
}
