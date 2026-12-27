export type HowItWorksNodes = {
  root: HTMLElement;
  openers: HTMLElement[];
  closer: HTMLElement;
  kicker: HTMLElement;
  title: HTMLElement;
  lede: HTMLElement;
  lawKickers: HTMLElement[];
  lawLeads: HTMLElement[];
  lawBodies: HTMLElement[];
  playTitle: HTMLElement;
  playBody: HTMLElement;
  turnTitle: HTMLElement;
  turnChess: HTMLElement;
  turnBuy: HTMLElement;
  turnTwist: HTMLElement;
  winTitle: HTMLElement;
  winBody: HTMLElement;
  economyTitle: HTMLElement;
  economyBody: HTMLElement;
  lifeTitle: HTMLElement;
  lifeBody: HTMLElement;
  olympusTitle: HTMLElement;
  olympusBody: HTMLElement;
  godsTitle: HTMLElement;
  aresLine: HTMLElement;
  aphroditeLine: HTMLElement;
  athenaLine: HTMLElement;
  zeusLine: HTMLElement;
  modesTitle: HTMLElement;
  oracleBody: HTMLElement;
  cpuBody: HTMLElement;
  lanBody: HTMLElement;
};

export type HowItWorksCopy = {
  open: string;
  close: string;
  kicker: string;
  title: string;
  lede: string;
  law1Kicker: string;
  law1Lead: string;
  law1Body: string;
  law2Kicker: string;
  law2Lead: string;
  law2Body: string;
  law3Kicker: string;
  law3Lead: string;
  law3Body: string;
  playTitle: string;
  playBody: string;
  turnTitle: string;
  turnChess: string;
  turnBuy: string;
  turnTwist: string;
  winTitle: string;
  winBody: string;
  economyTitle: string;
  economyBody: string;
  lifeTitle: string;
  lifeBody: string;
  olympusTitle: string;
  olympusBody: string;
  godsTitle: string;
  aresLine: string;
  aphroditeLine: string;
  athenaLine: string;
  zeusLine: string;
  modesTitle: string;
  oracleBody: string;
  cpuBody: string;
  lanBody: string;
};

export function isHowItWorksOpen(root: HTMLElement): boolean {
  return !root.hidden;
}

export function setHowItWorksOpen(root: HTMLElement, open: boolean): void {
  root.hidden = !open;
}

export function paintHowItWorks(nodes: HowItWorksNodes, copy: HowItWorksCopy): void {
  for (const opener of nodes.openers) {
    opener.setAttribute("aria-label", copy.open);
    opener.setAttribute("title", copy.open);
  }
  const textOpener = nodes.openers.find((opener) => opener.classList.contains("how-link"));
  if (textOpener) {
    textOpener.textContent = copy.open;
  }
  nodes.closer.setAttribute("aria-label", copy.close);
  nodes.closer.setAttribute("title", copy.close);
  nodes.kicker.textContent = copy.kicker;
  nodes.title.textContent = copy.title;
  nodes.lede.textContent = copy.lede;
  const kickers = [copy.law1Kicker, copy.law2Kicker, copy.law3Kicker];
  const leads = [copy.law1Lead, copy.law2Lead, copy.law3Lead];
  const bodies = [copy.law1Body, copy.law2Body, copy.law3Body];
  if (
    nodes.lawKickers.length !== 3 ||
    nodes.lawLeads.length !== 3 ||
    nodes.lawBodies.length !== 3
  ) {
    throw new Error("How it works needs three laws.");
  }
  for (let index = 0; index < 3; index += 1) {
    const kicker = nodes.lawKickers[index];
    const lead = nodes.lawLeads[index];
    const body = nodes.lawBodies[index];
    if (!kicker || !lead || !body) {
      throw new Error("How it works needs three laws.");
    }
    const kickerText = kickers[index];
    const leadText = leads[index];
    const bodyText = bodies[index];
    if (!kickerText || !leadText || !bodyText) {
      throw new Error("How it works needs three laws.");
    }
    kicker.textContent = kickerText;
    lead.textContent = leadText;
    body.textContent = bodyText;
  }
  nodes.playTitle.textContent = copy.playTitle;
  nodes.playBody.textContent = copy.playBody;
  nodes.turnTitle.textContent = copy.turnTitle;
  nodes.turnChess.textContent = copy.turnChess;
  nodes.turnBuy.textContent = copy.turnBuy;
  nodes.turnTwist.textContent = copy.turnTwist;
  nodes.winTitle.textContent = copy.winTitle;
  nodes.winBody.textContent = copy.winBody;
  nodes.economyTitle.textContent = copy.economyTitle;
  nodes.economyBody.textContent = copy.economyBody;
  nodes.lifeTitle.textContent = copy.lifeTitle;
  nodes.lifeBody.textContent = copy.lifeBody;
  nodes.olympusTitle.textContent = copy.olympusTitle;
  nodes.olympusBody.textContent = copy.olympusBody;
  nodes.godsTitle.textContent = copy.godsTitle;
  nodes.aresLine.textContent = copy.aresLine;
  nodes.aphroditeLine.textContent = copy.aphroditeLine;
  nodes.athenaLine.textContent = copy.athenaLine;
  nodes.zeusLine.textContent = copy.zeusLine;
  nodes.modesTitle.textContent = copy.modesTitle;
  nodes.oracleBody.textContent = copy.oracleBody;
  nodes.cpuBody.textContent = copy.cpuBody;
  nodes.lanBody.textContent = copy.lanBody;
}

export function howItWorksCopyFrom(
  read: (key: string) => string,
): HowItWorksCopy {
  return {
    open: read("how.open"),
    close: read("how.close"),
    kicker: read("how.kicker"),
    title: read("how.title"),
    lede: read("how.lede"),
    law1Kicker: read("how.law1Kicker"),
    law1Lead: read("how.law1Lead"),
    law1Body: read("how.law1Body"),
    law2Kicker: read("how.law2Kicker"),
    law2Lead: read("how.law2Lead"),
    law2Body: read("how.law2Body"),
    law3Kicker: read("how.law3Kicker"),
    law3Lead: read("how.law3Lead"),
    law3Body: read("how.law3Body"),
    playTitle: read("how.playTitle"),
    playBody: read("how.playBody"),
    turnTitle: read("how.turnTitle"),
    turnChess: read("how.turnChess"),
    turnBuy: read("how.turnBuy"),
    turnTwist: read("how.turnTwist"),
    winTitle: read("how.winTitle"),
    winBody: read("how.winBody"),
    economyTitle: read("how.economyTitle"),
    economyBody: read("how.economyBody"),
    lifeTitle: read("how.lifeTitle"),
    lifeBody: read("how.lifeBody"),
    olympusTitle: read("how.olympusTitle"),
    olympusBody: read("how.olympusBody"),
    godsTitle: read("how.godsTitle"),
    aresLine: read("how.aresLine"),
    aphroditeLine: read("how.aphroditeLine"),
    athenaLine: read("how.athenaLine"),
    zeusLine: read("how.zeusLine"),
    modesTitle: read("how.modesTitle"),
    oracleBody: read("how.oracleBody"),
    cpuBody: read("how.cpuBody"),
    lanBody: read("how.lanBody"),
  };
}