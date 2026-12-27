import { describe, expect, it } from "vitest";
import { apply, legalCommands } from "../../../engine/src/pipeline/turn.ts";
import { createGame } from "../../../engine/src/state/createGame.ts";
import { MemoryMatchRepository } from "../../../persist/src/index.ts";
import { TutorialController } from "../../tutorial/controller.ts";
import {
  isTutorialBuyCommand,
  isTutorialTwistCommand,
  replayPlayerOpeningBeat,
  stateAfterPlayerOpening,
} from "../../tutorial/opening.ts";
import { LocalMatchSession } from "../../match/session.ts";
import type { LocalMatch } from "../../match/types.ts";

describe("tutorial regression e2e", () => {
  it("replays the guided opening beat without rule drift", () => {
    const state = createGame();
    const beat = replayPlayerOpeningBeat(state);
    expect(beat.afterOpponent.current).toBe("white");
    expect(stateAfterPlayerOpening(state).current).toBe("black");
  });

  it("advances the coach through a buy and twist in session", async () => {
    const repo = new MemoryMatchRepository<LocalMatch>();
    const session = new LocalMatchSession(repo);
    await session.startTutorial();
    const controller = TutorialController.fromOpening();
    let state = createGame();
    controller.continueNarrate();
    const select = controller.currentStep();
    expect(select.kind).toBe("selectCell");
    if (select.kind !== "selectCell") {
      return;
    }
    controller.trySelectCell(select.cell);
    const move = controller.currentStep();
    expect(move.kind).toBe("move");
    if (move.kind !== "move") {
      return;
    }
    const moveCommand = { type: "MovePiece" as const, from: move.from, to: move.to };
    controller.tryCommand(moveCommand);
    await session.dispatch(moveCommand, "white");
    state = apply(state, moveCommand);
    expect(controller.currentStep().kind).toBe("narrate");
    controller.continueNarrate();
    const buy = deterministic(
      legalCommands(state).filter((command) => isTutorialBuyCommand(command)),
    );
    controller.tryCommand(buy);
    await session.dispatch(buy, "white");
    state = apply(state, buy);
    controller.continueNarrate();
    const twist = deterministic(
      legalCommands(state).filter((command) => isTutorialTwistCommand(command)),
    );
    controller.tryCommand(twist);
    await session.dispatch(twist, "white");
    expect(session.snapshot().match?.state.current).toBe("black");
  });
});

function deterministic<T extends { type: string }>(commands: T[]): T {
  const sorted = [...commands].sort((left, right) =>
    JSON.stringify(left).localeCompare(JSON.stringify(right)),
  );
  const command = sorted[0];
  if (!command) {
    throw new Error("expected command");
  }
  return command;
}