import { sameCell } from "../../engine/src/ids.ts";
import type { CellId, Command } from "../../engine/src/types.ts";
import {
  isTutorialBuyCommand,
  isTutorialTwistCommand,
} from "./opening.ts";

export type TutorialStep =
  | {
      kind: "narrate";
      titleKey: string;
      bodyKey: string;
    }
  | {
      kind: "selectCell";
      titleKey: string;
      bodyKey: string;
      cell: CellId;
    }
  | {
      kind: "move";
      titleKey: string;
      bodyKey: string;
      from: CellId;
      to: CellId;
    }
  | {
      kind: "buyOrSkip";
      titleKey: string;
      bodyKey: string;
    }
  | {
      kind: "twistOrSkip";
      titleKey: string;
      bodyKey: string;
    }
  | {
      kind: "runOpponent";
      titleKey: string;
      bodyKey: string;
    }
  | {
      kind: "epilogue";
      titleKey: string;
      bodyKey: string;
    }
  | {
      kind: "finish";
      titleKey: string;
      bodyKey: string;
    };

export function buildTutorialSteps(opening: { from: CellId; to: CellId }): TutorialStep[] {
  return [
    {
      kind: "narrate",
      titleKey: "tutorial.rotate.title",
      bodyKey: "tutorial.rotate.body",
    },
    {
      kind: "selectCell",
      titleKey: "tutorial.select.title",
      bodyKey: "tutorial.select.body",
      cell: opening.from,
    },
    {
      kind: "move",
      titleKey: "tutorial.move.title",
      bodyKey: "tutorial.move.body",
      from: opening.from,
      to: opening.to,
    },
    {
      kind: "narrate",
      titleKey: "tutorial.chessDone.title",
      bodyKey: "tutorial.chessDone.body",
    },
    {
      kind: "buyOrSkip",
      titleKey: "tutorial.buy.title",
      bodyKey: "tutorial.buy.body",
    },
    {
      kind: "narrate",
      titleKey: "tutorial.favor.title",
      bodyKey: "tutorial.favor.body",
    },
    {
      kind: "twistOrSkip",
      titleKey: "tutorial.twist.title",
      bodyKey: "tutorial.twist.body",
    },
    {
      kind: "narrate",
      titleKey: "tutorial.turnDone.title",
      bodyKey: "tutorial.turnDone.body",
    },
    {
      kind: "runOpponent",
      titleKey: "tutorial.opponent.title",
      bodyKey: "tutorial.opponent.body",
    },
    {
      kind: "narrate",
      titleKey: "tutorial.score.title",
      bodyKey: "tutorial.score.body",
    },
    {
      kind: "epilogue",
      titleKey: "tutorial.epilogue.title",
      bodyKey: "tutorial.epilogue.body",
    },
    {
      kind: "finish",
      titleKey: "tutorial.finish.title",
      bodyKey: "tutorial.finish.body",
    },
  ];
}

export function tutorialStepCount(steps: TutorialStep[]): number {
  return steps.length;
}

export function commandMatchesStep(step: TutorialStep, command: Command): boolean {
  if (step.kind === "move") {
    return (
      command.type === "MovePiece" &&
      sameCell(command.from, step.from) &&
      sameCell(command.to, step.to)
    );
  }
  if (step.kind === "buyOrSkip") {
    return isTutorialBuyCommand(command);
  }
  if (step.kind === "twistOrSkip") {
    return isTutorialTwistCommand(command);
  }
  return false;
}