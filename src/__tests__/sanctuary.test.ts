import { describe, expect, it } from "vitest";
import { COPY } from "../../engine/src/index.ts";
import { catalogFor, setActiveLocale, t } from "../i18n/index.ts";
import {
  lobbyOverlayOpen,
  productHuntBadgeVisible,
  sanctuaryReturnVisible,
} from "../sanctuary.ts";

describe("sanctuary overlay", () => {
  it("keeps the lobby overlay open until the player leaves the sanctuary", () => {
    expect(lobbyOverlayOpen("lobby", true)).toBe(true);
    expect(lobbyOverlayOpen("lobby", false)).toBe(false);
    expect(lobbyOverlayOpen("play", true)).toBe(false);
    expect(lobbyOverlayOpen("waiting", true)).toBe(true);
  });

  it("shows the return control only after leaving the lobby sanctuary", () => {
    expect(sanctuaryReturnVisible("lobby", false)).toBe(true);
    expect(sanctuaryReturnVisible("lobby", true)).toBe(false);
    expect(sanctuaryReturnVisible("play", false)).toBe(false);
  });

  it("shows Product Hunt only outside the sanctuary on the lobby screen", () => {
    expect(productHuntBadgeVisible("lobby", false)).toBe(true);
    expect(productHuntBadgeVisible("lobby", true)).toBe(false);
    expect(productHuntBadgeVisible("waiting", false)).toBe(true);
    expect(productHuntBadgeVisible("play", false)).toBe(false);
  });
});

describe("sanctuary copy", () => {
  it("keeps the English sanctuary lines aligned with COPY", () => {
    expect(COPY.lobby.leaveSanctuary).toBe("Leave the sanctuary");
    expect(COPY.lobby.enterSanctuary).toBe("Enter the sanctuary");
    expect(catalogFor("en").copy.lobby.leaveSanctuary).toBe(COPY.lobby.leaveSanctuary);
    expect(catalogFor("en").copy.lobby.enterSanctuary).toBe(COPY.lobby.enterSanctuary);
  });

  it("uses temenos wording in Greek", () => {
    setActiveLocale("el");
    expect(t("copy.lobby.leaveSanctuary")).toBe("Βγες από το τέμενος");
    expect(t("copy.lobby.enterSanctuary")).toBe("Μπες στο τέμενος");
    setActiveLocale("en");
  });
});
