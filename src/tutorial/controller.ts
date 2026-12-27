import { sameCell } from "../../engine/src/ids.ts";
import { createGame } from "../../engine/src/state/createGame.ts";
import type { CellId, Command, GameState } from "../../engine/src/types.ts";
import { tutorialEndVignette } from "./fixtures/endVignette.ts";
import { opponentTurnCommands, tutorialPawnFrom, tutorialPawnTo } from "./opening.ts";
import {
  buildTutorialSteps,
  commandMatchesStep,
  type TutorialStep,
  tutorialStepCount,
} from "./steps.ts";

export type TutorialProgress = {
  index: number;
  total: number;
};

export class TutorialController {
  readonly steps: TutorialStep[];
  private index = 0;
  private awaitingContinue = true;
  private opponentQueue: Command[] = [];
  private opponentRunning = false;
  private epilogueShown = false;

  constructor(steps: TutorialStep[] = buildTutorialSteps(this.openingCells())) {
    this.steps = steps;
    const first = steps[0];
    this.awaitingContinue = first?.kind === "narrate" || first?.kind === "finish";
  }

  static fromOpening(): TutorialController {
    return new TutorialController();
  }

  private openingCells(): { from: CellId; to: CellId } {
    const state = createGame();
    return { from: tutorialPawnFrom(state), to: tutorialPawnTo(state) };
  }

  progress(): TutorialProgress {
    return { index: this.index + 1, total: tutorialStepCount(this.steps) };
  }

  currentStep(): TutorialStep {
    const step = this.steps[this.index];
    if (!step) {
      throw new Error("tutorial step index out of range");
    }
    return step;
  }

  isComplete(): boolean {
    return this.index >= this.steps.length;
  }

  allowsBoardInput(): boolean {
    if (this.awaitingContinue || this.opponentRunning) {
      return false;
    }
    const kind = this.currentStep().kind;
    return kind === "selectCell" || kind === "move";
  }

  allowsHudCommands(): boolean {
    if (this.awaitingContinue || this.opponentRunning) {
      return false;
    }
    const kind = this.currentStep().kind;
    return kind === "buyOrSkip" || kind === "twistOrSkip";
  }

  reconcilePhase(state: GameState): void {
    const step = this.currentStep();
    if (step.kind === "buyOrSkip" && state.phase !== "buy") {
      this.skipToStepKind("twistOrSkip");
    }
    if (step.kind === "twistOrSkip" && state.phase !== "twist") {
      this.skipToStepKind("runOpponent");
    }
  }

  private skipToStepKind(kind: TutorialStep["kind"]): void {
    let guard = 0;
    while (this.currentStep().kind !== kind && this.index < this.steps.length - 1 && guard < 8) {
      this.forceAdvance();
      guard += 1;
    }
  }

  private forceAdvance(): void {
    this.index += 1;
    const step = this.steps[this.index];
    if (!step) {
      return;
    }
    this.awaitingContinue =
      step.kind === "narrate" || step.kind === "epilogue" || step.kind === "finish";
    if (step.kind === "epilogue") {
      this.epilogueShown = false;
    }
  }

  allowsContinue(): boolean {
    const step = this.currentStep();
    if (step.kind === "finish") {
      return true;
    }
    if (this.opponentRunning) {
      return false;
    }
    if (step.kind === "narrate" || step.kind === "epilogue") {
      return this.awaitingContinue;
    }
    return false;
  }

  needsEpilogueState(): boolean {
    return this.currentStep().kind === "epilogue" && !this.epilogueShown;
  }

  epilogueSnapshot(): { state: GameState; history: Command[] } {
    return tutorialEndVignette();
  }

  markEpilogueShown(): void {
    this.epilogueShown = true;
    this.awaitingContinue = true;
  }

  continueNarrate(): void {
    if (!this.allowsContinue()) {
      throw new Error("tutorial continue is not available");
    }
    const step = this.currentStep();
    if (step.kind === "epilogue" && !this.epilogueShown) {
      throw new Error("tutorial epilogue must load before continue");
    }
    this.awaitingContinue = false;
    if (step.kind === "finish") {
      this.index = this.steps.length;
      return;
    }
    this.advance();
  }

  trySelectCell(cell: CellId): "accept" | "reject" | "ignore" {
    const step = this.currentStep();
    if (step.kind !== "selectCell" || this.awaitingContinue) {
      return "ignore";
    }
    if (!sameCell(cell, step.cell)) {
      return "reject";
    }
    this.advance();
    return "accept";
  }

  tryCommand(command: Command): "accept" | "reject" | "ignore" {
    const step = this.currentStep();
    if (!commandMatchesStep(step, command)) {
      if (step.kind === "move" || step.kind === "buyOrSkip" || step.kind === "twistOrSkip") {
        return "reject";
      }
      return "ignore";
    }
    this.advance();
    return "accept";
  }

  beginOpponentIfNeeded(state: GameState): Command[] {
    if (this.currentStep().kind !== "runOpponent" || this.opponentRunning) {
      return [];
    }
    this.opponentQueue = opponentTurnCommands(state);
    this.opponentRunning = true;
    this.awaitingContinue = false;
    return [...this.opponentQueue];
  }

  opponentCommandsPending(): boolean {
    return this.opponentRunning && this.opponentQueue.length > 0;
  }

  popOpponentCommand(): Command | null {
    const command = this.opponentQueue.shift() ?? null;
    if (this.opponentRunning && this.opponentQueue.length === 0) {
      this.opponentRunning = false;
      this.advance();
    }
    return command;
  }

  highlightCells(step: TutorialStep): CellId[] {
    if (step.kind === "selectCell") {
      return [step.cell];
    }
    if (step.kind === "move") {
      return [step.from, step.to];
    }
    return [];
  }

  private advance(): void {
    this.index += 1;
    const step = this.steps[this.index];
    if (!step) {
      return;
    }
    this.awaitingContinue =
      step.kind === "narrate" || step.kind === "epilogue" || step.kind === "finish";
    if (step.kind === "epilogue") {
      this.epilogueShown = false;
    }
  }
}