import type { PlayerId } from "../../engine/src/index.ts";

export type TurnCopy = {
  toMove: string;
  yourTurn: string;
  waitingTurn: string;
  turnMeta: string;
};

export function turnStatusLine(input: {
  current: PlayerId;
  lanSeat: PlayerId | null;
  copy: TurnCopy;
}): string {
  const lead =
    input.lanSeat === null
      ? input.copy.toMove
      : input.lanSeat === input.current
        ? input.copy.yourTurn
        : input.copy.waitingTurn;
  return `${lead} · ${input.copy.turnMeta}`;
}

export function canControlSeat(input: {
  view: string;
  simulation: boolean;
  tutorial: boolean;
  tutorialBoardOpen: boolean;
  lanSeat: PlayerId | null;
  humanSeat?: PlayerId | null;
  current: PlayerId | null;
}): boolean {
  if (input.view !== "play" || input.simulation || !input.current) {
    return false;
  }
  if (input.tutorial && !input.tutorialBoardOpen) {
    return false;
  }
  if (input.lanSeat !== null) {
    return input.lanSeat === input.current;
  }
  if (input.humanSeat !== undefined && input.humanSeat !== null) {
    return input.humanSeat === input.current;
  }
  return true;
}
