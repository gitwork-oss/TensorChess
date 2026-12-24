import { describe, expect, it } from "vitest";
import { defaultLanChampionName, resolveLanChampionName } from "../lanSetup.ts";

const seats = { white: "Olympian", black: "Hades" };

describe("LAN champion names", () => {
  it("defaults the host to Olympian and the guest to Hades", () => {
    expect(defaultLanChampionName("host", seats)).toBe("Olympian");
    expect(defaultLanChampionName("join", seats)).toBe("Hades");
  });

  it("keeps a typed name and falls back when the field is blank", () => {
    expect(resolveLanChampionName("Ada", "host", seats)).toBe("Ada");
    expect(resolveLanChampionName("  ", "join", seats)).toBe("Hades");
  });
});
