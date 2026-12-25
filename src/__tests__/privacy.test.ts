import { describe, expect, it } from "vitest";
import { catalogFor, t } from "../i18n/index.ts";
import { paintPrivacy, privacyCopyFrom, SECURITY_ADVISORIES_URL } from "../privacy.ts";

function privacyNodes(): Parameters<typeof paintPrivacy>[0] {
  return {
    root: document.createElement("section"),
    opener: document.createElement("button"),
    closer: document.createElement("button"),
    securityLink: document.createElement("a"),
    kicker: document.createElement("p"),
    title: document.createElement("h2"),
    updated: document.createElement("p"),
    intro: document.createElement("p"),
    localTitle: document.createElement("p"),
    localBody: document.createElement("p"),
    pagesTitle: document.createElement("p"),
    pagesBody: document.createElement("p"),
    lanTitle: document.createElement("p"),
    lanBody: document.createElement("p"),
    thirdTitle: document.createElement("p"),
    thirdIntro: document.createElement("p"),
    thirdParties: [
      document.createElement("li"),
      document.createElement("li"),
      document.createElement("li"),
      document.createElement("li"),
    ],
    analyticsTitle: document.createElement("p"),
    analyticsBody: document.createElement("p"),
    choicesTitle: document.createElement("p"),
    choices: [document.createElement("li"), document.createElement("li"), document.createElement("li")],
    choicesOutro: document.createElement("p"),
    contactTitle: document.createElement("p"),
    contactBefore: document.createElement("span"),
    contactLinkLabel: document.createElement("a"),
    contactMid: document.createElement("span"),
    contactEmail: document.createElement("a"),
  };
}

describe("privacy policy overlay", () => {
  it("paints English copy and wires the security advisories link", () => {
    const nodes = privacyNodes();
    paintPrivacy(nodes, privacyCopyFrom((key) => t(key)));
    expect(nodes.title.textContent).toBe(catalogFor("en").privacy.title);
    expect(nodes.securityLink.href).toBe(SECURITY_ADVISORIES_URL);
    expect(nodes.contactEmail.href).toBe("mailto:hello@gitwork.dev");
  });
});