import { legalCommands } from "../../engine/src/index.ts";
import type { LocalMatchSession } from "../match/session.ts";
import type { CommandPolicy } from "./policy.ts";

export class SimulationRunner {
  private readonly session: LocalMatchSession;
  private policy: CommandPolicy;
  private readonly delayMs: number;
  private timer: number | null = null;
  private active = false;
  private paused = false;

  constructor(session: LocalMatchSession, policy: CommandPolicy, delayMs = 450) {
    this.session = session;
    this.policy = policy;
    this.delayMs = delayMs;
  }

  get running(): boolean {
    return this.active && !this.paused;
  }

  get isPaused(): boolean {
    return this.paused;
  }

  setPolicy(policy: CommandPolicy): void {
    this.policy = policy;
  }

  start(): void {
    this.active = true;
    this.paused = false;
    this.schedule();
  }

  pause(): void {
    this.paused = true;
    this.clear();
  }

  resume(): void {
    if (!this.active) {
      return;
    }
    this.paused = false;
    this.schedule();
  }

  stop(): void {
    this.active = false;
    this.paused = false;
    this.clear();
  }

  private schedule(): void {
    this.clear();
    if (!this.active || this.paused) {
      return;
    }
    this.timer = window.setTimeout(() => {
      void this.step();
    }, this.delayMs);
  }

  private async step(): Promise<void> {
    if (!this.active || this.paused) {
      return;
    }
    const snapshot = this.session.snapshot();
    const match = snapshot.match;
    if (
      !match ||
      (match.mode !== "simulation" && match.mode !== "cpu") ||
      match.state.phase === "ended"
    ) {
      this.stop();
      return;
    }
    if (snapshot.view !== "play") {
      this.schedule();
      return;
    }
    if (match.mode === "cpu") {
      if (match.humanSeat !== "white" && match.humanSeat !== "black") {
        throw new Error("VS CPU match is missing the human seat");
      }
      if (match.state.current === match.humanSeat) {
        this.schedule();
        return;
      }
    }

    const commands = legalCommands(match.state);
    if (commands.length === 0) {
      this.stop();
      return;
    }

    await this.session.dispatch(this.policy.choose(match.state, commands));
    this.schedule();
  }

  private clear(): void {
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
  }
}
