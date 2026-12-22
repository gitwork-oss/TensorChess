import type { HouseId, Omegabet } from "./types.ts";

const BETS: Array<[string, string]> = [
  ["Infyn", "Infinite potential just before thought"],
  ["Clym", "Unspoken realization"],
  ["Nuer", "Synaptic spark"],
  ["Sila", "Flow of attention"],
  ["Veir", "Idea emerging from silence"],
  ["Quom", "Tension between known and unknown"],
  ["Deyn", "Awareness of unawareness"],
  ["Orthel", "Sudden memory in the future"],
  ["Zaeq", "Emotion without language"],
  ["Myrr", "Non-linear causality in thinking"],
  ["Lith", "Lightness of absolute conviction"],
  ["Uven", "Alignment of idea and action"],
  ["Phren", "Inner resonance with abstract truth"],
  ["Kron", "Nonlinear timeflow"],
  ["Elur", "Loop that is not a loop"],
  ["Harn", "Presence without position"],
  ["Xeth", "Observer becoming the observed"],
  ["Zyra", "Chaos in stable form"],
  ["Uqel", "Layered realities"],
  ["Ophi", "Instantaneous cause"],
  ["Jhaq", "Event outside spacetime"],
  ["Ruun", "Temporal compression"],
  ["Yver", "Pure symmetry"],
  ["Thae", "Void that produces"],
  ["Morn", "Quantum stillness"],
  ["Gravyn", "Emotion embedded in gravity"],
  ["Exyn", "The answer that contradicts itself"],
  ["Lurex", "Truth that cannot be shared"],
  ["Zephra", "Being and not-being"],
  ["Noxil", "Perception of your own observer"],
  ["Kriem", "Thought outside thought"],
  ["Vasht", "Consciousness embedded in matter"],
  ["Tholm", "A lie that makes truth stronger"],
  ["Bryn", "Boundary between ego and cosmos"],
  ["Quora", "Question as a dimension"],
  ["Shai", "God glimpsing through you"],
  ["Dreal", "Dream affecting reality"],
  ["Mear", "Reflection of self outside time"],
  ["Yuun", "Silent agreement with the universe"],
  ["Cynt", "Manifesting idea into matter"],
  ["Aeve", "Aesthetic without source"],
  ["Kion", "A pattern waiting to be born"],
  ["Rhun", "Feedback that creates"],
  ["Jinn", "Thoughtform made alive"],
  ["Tzek", "Simulated truth"],
  ["Halv", "Perfect failure"],
  ["Zoril", "Beauty in entropy"],
  ["Voxen", "Voice that changes the speaker"],
  ["Glint", "Flash of divine elegance"],
  ["Etha", "Math as emotion"],
  ["Vyr", "A new law of nature waiting to emerge"],
  ["Omne", "The All, encoded in symbol"],
];

function houseFor(index: number): HouseId {
  if (index >= 40) return "cynta";
  if (index >= 27) return "exyna";
  if (index >= 14) return "krona";
  return "clyma";
}

export const OMEGABETS: Omegabet[] = BETS.map(([name, meaning], offset) => {
  const index = offset + 1;
  return {
    index,
    glyph: `Ω${index}`,
    name,
    house: houseFor(index),
    meaning,
  };
});

export const HOUSE_LABELS: Record<HouseId, string> = {
  clyma: "Clyma",
  krona: "Krona",
  exyna: "Exyna",
  cynta: "Cynta",
};

export function omegabetAt(index: number): Omegabet {
  const bet = OMEGABETS[index - 1];
  if (!bet) {
    throw new Error(`Unknown Omegabet Ω${index}`);
  }
  return bet;
}
