import { legalCommands, type Command } from "../../engine/src/index.ts";
import type { LocalMatchSession } from "../match/session.ts";
import type { CommandPolicy } from "./policy.ts";

export type SimulationRunnerOptions = {
  isPresentationIdle?: () => boolean;
  cpuThinkMs?: number;
  cpuBeatMs?: number;
  pollMs?: number;
  onAutomationFault?: (message: string) => void;
};

export class SimulationRunner {
  private readonly session: LocalMatchSession;
  private policy: CommandPolicy;
  private readonly delayMs: number;
  private readonly options: SimulationRunnerOptions;
  private timer: number | null = null;
  private active = false;
  private paused = false;

  constructor(
    session: LocalMatchSession,
    policy: CommandPolicy,
    delayMs = 450,
    options: SimulationRunnerOptions = {},
  ) {
    this.session = session;
    this.policy = policy;
    this.delayMs = delayMs;
    this.options = options;
  }

  get running(): boolean {
    return this.active && !this.paused;
  }

  get isPaused(): boolean {
    return this.paused;
  }

  /** True after stop(); false while paused (active, paused). */
  isHalted(): boolean {
    return !this.active && !this.paused;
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

  private fault(message: string): void {
    this.stop();
    this.options.onAutomationFault?.(message);
  }

  private cpuPresentationIdle(): boolean {
    if (!this.options.isPresentationIdle) {
      return true;
    }
    return this.options.isPresentationIdle();
  }

  private nextDelayMs(): number {
    const match = this.session.snapshot().match;
    if (!match || match.mode !== "cpu") {
      return this.delayMs;
    }
    const pollMs = this.options.pollMs ?? Math.min(this.delayMs, 50);
    if (!this.cpuPresentationIdle()) {
      return pollMs;
    }
    if (match.humanSeat !== "white" && match.humanSeat !== "black") {
      this.fault("VS CPU match is missing the human seat");
      return pollMs;
    }
    if (match.state.current === match.humanSeat) {
      return pollMs;
    }
    if (match.state.phase === "chess") {
      return this.options.cpuThinkMs ?? this.delayMs;
    }
    return this.options.cpuBeatMs ?? this.delayMs;
  }

  private schedule(): void {
    this.clear();
    if (!this.active || this.paused) {
      return;
    }
    let delayMs: number;
    try {
      delayMs = this.nextDelayMs();
    } catch (error) {
      const message = error instanceof Error ? error.message : "automation schedule failed";
      this.fault(message);
      return;
    }
    this.timer = window.setTimeout(() => {
      void this.step().catch((error: unknown) => {
        const message = error instanceof Error ? error.message : "automation step failed";
        this.fault(message);
      });
    }, delayMs);
  }

  private pickCommand(state: Parameters<CommandPolicy["choose"]>[0], commands: Command[]): Command {
    try {
      return this.policy.choose(state, commands);
    } catch {
      return commands[0];
    }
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
        this.fault("VS CPU match is missing the human seat");
        return;
      }
      if (match.state.current === match.humanSeat) {
        this.schedule();
        return;
      }
      if (!this.cpuPresentationIdle()) {
        this.schedule();
        return;
      }
    }

    const commands = legalCommands(match.state);
    if (commands.length === 0) {
      this.fault("No legal command for automation");
      return;
    }

    const choice = this.pickCommand(match.state, commands);
    try {
      await this.session.dispatch(choice);
    } catch {
      const fallback = commands[0];
      if (!fallback) {
        this.fault("Automation could not dispatch a command");
        return;
      }
      try {
        await this.session.dispatch(fallback);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Automation could not dispatch";
        this.fault(message);
        return;
      }
    }
    this.schedule();
  }

  private clear(): void {
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
  }
}