export type HouseId = "clyma" | "krona" | "exyna" | "cynta";

export type Omegabet = {
  index: number;
  glyph: string;
  name: string;
  house: HouseId;
  meaning: string;
};

export type RankSignals = {
  id: string;
  lifeScore: number;
  love: number;
  hate: number;
  loyalty: number;
  jealousy: number;
  respect: number;
  fear: number;
};

export type RankCard = {
  id: string;
  power: number;
  omega: number;
  bet: Omegabet;
  place: number;
};
