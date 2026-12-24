import { describe, expect, it } from "vitest";
import { catalogFor, setActiveLocale, t } from "../i18n/index.ts";
import { GITWORK_HOME_URL, paintGitworkCopyright } from "../footer.ts";

describe("site footer", () => {
  it("paints the Gitwork.dev copyright link", () => {
    setActiveLocale("en");
    const link = document.createElement("a");
    paintGitworkCopyright(link, t("footer.copyright"), t("footer.copyrightTitle"));
    expect(link.href).toBe(`${GITWORK_HOME_URL}/`);
    expect(link.textContent).toBe("© Gitwork.dev");
    expect(link.getAttribute("aria-label")).toBe(catalogFor("en").footer.copyrightTitle);
  });

  it("paints Greek copyright copy", () => {
    setActiveLocale("el");
    const link = document.createElement("a");
    paintGitworkCopyright(link, t("footer.copyright"), t("footer.copyrightTitle"));
    expect(link.textContent).toBe(catalogFor("el").footer.copyright);
    expect(link.href).toBe(`${GITWORK_HOME_URL}/`);
    setActiveLocale("en");
  });

  it("rejects an empty copyright label", () => {
    const link = document.createElement("a");
    expect(() => paintGitworkCopyright(link, "  ", "Gitwork.dev")).toThrow(/copyright is required/);
    expect(() => paintGitworkCopyright(link, "© Gitwork.dev", "")).toThrow(/title is required/);
  });
});
