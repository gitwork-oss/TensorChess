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
        lanSeat: "white",
        current: "white",
      }),
    ).toBe(false);
    expect(
      canControlSeat({
        view: "play",
        simulation: true,
        lanSeat: null,
        current: "white",
      }),
    ).toBe(false);
    expect(
      canControlSeat({
        view: "play",
        simulation: false,
        lanSeat: null,
        current: null,
      }),
    ).toBe(false);
    expect(
      canControlSeat({
        view: "play",
        simulation: false,
        lanSeat: null,
        current: "white",
      }),
    ).toBe(true);
  });

  it("lets the human act only on their VS CPU seat", () => {
    expect(
      canControlSeat({
        view: "play",
        simulation: false,
        lanSeat: null,
        humanSeat: "black",
        current: "black",
      }),
    ).toBe(true);
    expect(
      canControlSeat({
        view: "play",
        simulation: false,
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