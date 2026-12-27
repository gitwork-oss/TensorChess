import { describe, expect, it } from "vitest";
import { apply, legalCommands } from "../../../engine/src/pipeline/turn.ts";
import { createGame } from "../../../engine/src/state/createGame.ts";
import type { GameState } from "../../../engine/src/types.ts";
import { TutorialController } from "../controller.ts";
import {
  isTutorialBuyCommand,
  isTutorialTwistCommand,
  stateAfterPlayerOpening,
  tutorialPawnFrom,
} from "../opening.ts";

function deterministicCommand<T extends { type: string }>(commands: T[]): T {
  const sorted = [...commands].sort((left, right) =>
    JSON.stringify(left).localeCompare(JSON.stringify(right)),
  );
  const command = sorted[0];
  if (!command) {
    throw new Error("expected a command");
  }
  return command;
}

function advanceToOpponent(controller: TutorialController, state: GameState): GameState {
  let cursor = state;
  while (controller.currentStep().kind !== "runOpponent") {
    const step = controller.currentStep();
    if (step.kind === "narrate") {
      controller.continueNarrate();
      continue;
    }
    if (step.kind === "selectCell") {
      expect(controller.trySelectCell(step.cell)).toBe("accept");
      continue;
    }
    if (step.kind === "move") {
      const command = { type: "MovePiece" as const, from: step.from, to: step.to };
      expect(controller.tryCommand(command)).toBe("accept");
      cursor = apply(cursor, command);
      continue;
    }
    if (step.kind === "buyOrSkip") {
      const command = deterministicCommand(
        legalCommands(cursor).filter((entry) => isTutorialBuyCommand(entry)),
      );
      expect(controller.tryCommand(command)).toBe("accept");
      cursor = apply(cursor, command);
      continue;
    }
    if (step.kind === "twistOrSkip") {
      const command = deterministicCommand(
        legalCommands(cursor).filter((entry) => isTutorialTwistCommand(entry)),
      );
      expect(controller.tryCommand(command)).toBe("accept");
      cursor = apply(cursor, command);
      continue;
    }
    throw new Error(`unexpected step ${step.kind}`);
  }
  return cursor;
}

describe("TutorialController", () => {
  it("starts on a narrate step and advances on continue", () => {
    const controller = TutorialController.fromOpening();
    expect(controller.currentStep().kind).toBe("narrate");
    expect(controller.allowsContinue()).toBe(true);
    expect(controller.allowsBoardInput()).toBe(false);
    controller.continueNarrate();
    expect(controller.currentStep().kind).toBe("selectCell");
    expect(controller.allowsBoardInput()).toBe(true);
  });

  it("rejects the wrong selected cell", () => {
    const controller = TutorialController.fromOpening();
    controller.continueNarrate();
    const wrong = { face: 3, index: 0 };
    expect(controller.trySelectCell(wrong)).toBe("reject");
    const state = createGame();
    expect(controller.trySelectCell(tutorialPawnFrom(state))).toBe("accept");
    expect(controller.currentStep().kind).toBe("move");
  });

  it("queues opponent commands on the runOpponent step", () => {
    const controller = TutorialController.fromOpening();
    const state = advanceToOpponent(controller, createGame());
    expect(state).toEqual(stateAfterPlayerOpening(createGame()));
    const commands = controller.beginOpponentIfNeeded(state);
    expect(commands.length).toBeGreaterThan(0);
    while (controller.popOpponentCommand()) {
      // drain
    }
    expect(controller.currentStep().kind).toBe("narrate");
  });
});