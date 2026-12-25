export const PRIVACY_CONTACT_EMAIL = "hello@gitwork.dev";

export const SECURITY_ADVISORIES_URL =
  "https://github.com/gitwork-oss/TensorChess/security/advisories";

export type PrivacyNodes = {
  root: HTMLElement;
  opener: HTMLElement;
  closer: HTMLElement;
  securityLink: HTMLAnchorElement;
  kicker: HTMLElement;
  title: HTMLElement;
  updated: HTMLElement;
  intro: HTMLElement;
  localTitle: HTMLElement;
  localBody: HTMLElement;
  pagesTitle: HTMLElement;
  pagesBody: HTMLElement;
  lanTitle: HTMLElement;
  lanBody: HTMLElement;
  thirdTitle: HTMLElement;
  thirdIntro: HTMLElement;
  thirdParties: HTMLElement[];
  analyticsTitle: HTMLElement;
  analyticsBody: HTMLElement;
  choicesTitle: HTMLElement;
  choices: HTMLElement[];
  choicesOutro: HTMLElement;
  contactTitle: HTMLElement;
  contactBefore: HTMLElement;
  contactLinkLabel: HTMLElement;
  contactMid: HTMLElement;
  contactEmail: HTMLAnchorElement;
};

export type PrivacyCopy = {
  close: string;
  kicker: string;
  title: string;
  updated: string;
  intro: string;
  localTitle: string;
  localBody: string;
  pagesTitle: string;
  pagesBody: string;
  lanTitle: string;
  lanBody: string;
  thirdTitle: string;
  thirdIntro: string;
  third1: string;
  third2: string;
  third3: string;
  third4: string;
  analyticsTitle: string;
  analyticsBody: string;
  choicesTitle: string;
  choice1: string;
  choice2: string;
  choice3: string;
  choicesOutro: string;
  contactTitle: string;
  contactBefore: string;
  contactLinkLabel: string;
  contactMid: string;
};

export function isPrivacyOpen(root: HTMLElement): boolean {
  return !root.hidden;
}

export function setPrivacyOpen(root: HTMLElement, open: boolean): void {
  root.hidden = !open;
}

export function paintPrivacy(nodes: PrivacyNodes, copy: PrivacyCopy): void {
  nodes.closer.setAttribute("aria-label", copy.close);
  nodes.closer.setAttribute("title", copy.close);
  nodes.kicker.textContent = copy.kicker;
  nodes.title.textContent = copy.title;
  nodes.updated.textContent = copy.updated;
  nodes.intro.textContent = copy.intro;
  nodes.localTitle.textContent = copy.localTitle;
  nodes.localBody.textContent = copy.localBody;
  nodes.pagesTitle.textContent = copy.pagesTitle;
  nodes.pagesBody.textContent = copy.pagesBody;
  nodes.lanTitle.textContent = copy.lanTitle;
  nodes.lanBody.textContent = copy.lanBody;
  nodes.thirdTitle.textContent = copy.thirdTitle;
  nodes.thirdIntro.textContent = copy.thirdIntro;
  const thirdLines = [copy.third1, copy.third2, copy.third3, copy.third4];
  if (nodes.thirdParties.length !== thirdLines.length) {
    throw new Error("privacy needs four third-party lines");
  }
  for (let index = 0; index < thirdLines.length; index += 1) {
    const node = nodes.thirdParties[index];
    const line = thirdLines[index];
    if (!node || !line) {
      throw new Error("privacy needs four third-party lines");
    }
    node.textContent = line;
  }
  nodes.analyticsTitle.textContent = copy.analyticsTitle;
  nodes.analyticsBody.textContent = copy.analyticsBody;
  nodes.choicesTitle.textContent = copy.choicesTitle;
  const choiceLines = [copy.choice1, copy.choice2, copy.choice3];
  if (nodes.choices.length !== choiceLines.length) {
    throw new Error("privacy needs three choice lines");
  }
  for (let index = 0; index < choiceLines.length; index += 1) {
    const node = nodes.choices[index];
    const line = choiceLines[index];
    if (!node || !line) {
      throw new Error("privacy needs three choice lines");
    }
    node.textContent = line;
  }
  nodes.choicesOutro.textContent = copy.choicesOutro;
  nodes.contactTitle.textContent = copy.contactTitle;
  nodes.contactBefore.textContent = copy.contactBefore;
  nodes.contactLinkLabel.textContent = copy.contactLinkLabel;
  nodes.contactMid.textContent = copy.contactMid;
  nodes.contactEmail.href = `mailto:${PRIVACY_CONTACT_EMAIL}`;
  nodes.contactEmail.textContent = PRIVACY_CONTACT_EMAIL;
  nodes.securityLink.href = SECURITY_ADVISORIES_URL;
  nodes.securityLink.target = "_blank";
  nodes.securityLink.rel = "noopener noreferrer";
}

export function privacyCopyFrom(read: (key: string) => string): PrivacyCopy {
  return {
    close: read("privacy.close"),
    kicker: read("privacy.kicker"),
    title: read("privacy.title"),
    updated: read("privacy.updated"),
    intro: read("privacy.intro"),
    localTitle: read("privacy.localTitle"),
    localBody: read("privacy.localBody"),
    pagesTitle: read("privacy.pagesTitle"),
    pagesBody: read("privacy.pagesBody"),
    lanTitle: read("privacy.lanTitle"),
    lanBody: read("privacy.lanBody"),
    thirdTitle: read("privacy.thirdTitle"),
    thirdIntro: read("privacy.thirdIntro"),
    third1: read("privacy.third1"),
    third2: read("privacy.third2"),
    third3: read("privacy.third3"),
    third4: read("privacy.third4"),
    analyticsTitle: read("privacy.analyticsTitle"),
    analyticsBody: read("privacy.analyticsBody"),
    choicesTitle: read("privacy.choicesTitle"),
    choice1: read("privacy.choice1"),
    choice2: read("privacy.choice2"),
    choice3: read("privacy.choice3"),
    choicesOutro: read("privacy.choicesOutro"),
    contactTitle: read("privacy.contactTitle"),
    contactBefore: read("privacy.contactBefore"),
    contactLinkLabel: read("privacy.contactLinkLabel"),
    contactMid: read("privacy.contactMid"),
  };
}