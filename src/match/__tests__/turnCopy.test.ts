import { describe, expect, it } from "vitest";
import { canControlSeat, turnStatusLine } from "../turnCopy.ts";

const copy = {
  toMove: "Ada to move",
  yourTurn: "Your turn, Ada",
  waitingTurn: "Waiting for Ada",
  turnMeta: "turn 1",
};

describe("turnCopy", () => {
  it("blocks simulation and non-play views from acting", () => {
    expect(
      canControlSeat({
        view: "lobby",
        simulation: false,
        tutorial: false,
        tutorialBoardOpen: true,
        lanSeat: "white",
        current: "white",
      }),
    ).toBe(false);
    expect(
      canControlSeat({
        view: "play",
        simulation: true,
        tutorial: false,
        tutorialBoardOpen: true,
        lanSeat: null,
        current: "white",
      }),
    ).toBe(false);
    expect(
      canControlSeat({
        view: "play",
        simulation: false,
        tutorial: false,
        tutorialBoardOpen: true,
        lanSeat: null,
        current: null,
      }),
    ).toBe(false);
    expect(
      canControlSeat({
        view: "play",
        simulation: false,
        tutorial: false,
        tutorialBoardOpen: true,
        lanSeat: null,
        current: "white",
      }),
    ).toBe(true);
  });

  it("blocks tutorial input while the coach step is narrating", () => {
    expect(
      canControlSeat({
        view: "play",
        simulation: false,
        tutorial: true,
        tutorialBoardOpen: false,
        lanSeat: null,
        humanSeat: "white",
        current: "white",
      }),
    ).toBe(false);
  });

  it("lets the human act only on their VS CPU seat", () => {
    expect(
      canControlSeat({
        view: "play",
        simulation: false,
        tutorial: false,
        tutorialBoardOpen: true,
        lanSeat: null,
        humanSeat: "black",
        current: "black",
      }),
    ).toBe(true);
    expect(
      canControlSeat({
        view: "play",
        simulation: false,
        tutorial: false,
        tutorialBoardOpen: true,
        lanSeat: null,
        humanSeat: "black",
        current: "white",
      }),
    ).toBe(false);
  });

  it("formats local and LAN turn lines", () => {
    expect(
      turnStatusLine({ current: "black", lanSeat: null, copy }),
    ).toBe("Ada to move · turn 1");
    expect(
      turnStatusLine({ current: "white", lanSeat: "white", copy }),
    ).toBe("Your turn, Ada · turn 1");
  });
});