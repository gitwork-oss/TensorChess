export const CC_BY_4_LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/";
export const INCOMPETECH_SOURCE_URL = "https://incompetech.com/music/royalty-free/";
export const COSMIC_SWIMMER_BPM = 114;

export type PlaylistTrack = {
  id: string;
  file: string;
  title: string;
  artist: string;
  bpm: number;
  isrc: string;
  licenseUrl: string;
  sourceUrl: string;
  credit: string;
};

function creditLine(title: string, artist: string, sourceLabel: string): string {
  return `"${title}" ${artist} (${sourceLabel}) Licensed under Creative Commons: By Attribution 4.0 License ${CC_BY_4_LICENSE_URL}`;
}

function macLeodTrack(
  id: string,
  file: string,
  title: string,
  bpm: number,
  isrc: string,
): PlaylistTrack {
  return {
    id,
    file,
    title,
    artist: "Kevin MacLeod",
    bpm,
    isrc,
    licenseUrl: CC_BY_4_LICENSE_URL,
    sourceUrl: INCOMPETECH_SOURCE_URL,
    credit: creditLine(title, "Kevin MacLeod", "incompetech.com"),
  };
}

function fmaTrack(
  id: string,
  file: string,
  title: string,
  artist: string,
  bpm: number,
  sourceUrl: string,
): PlaylistTrack {
  return {
    id,
    file,
    title,
    artist,
    bpm,
    isrc: "",
    licenseUrl: CC_BY_4_LICENSE_URL,
    sourceUrl,
    credit: creditLine(title, artist, "freemusicarchive.org"),
  };
}

export const PLAYLIST: readonly PlaylistTrack[] = [
  macLeodTrack("arcane", "arcane.mp3", "Arcane", 93, "USUAN1100831"),
  macLeodTrack("rite-of-passage", "rite-of-passage.mp3", "Rite of Passage", 126, "USUAN1100829"),
  macLeodTrack("lotus", "lotus.mp3", "Lotus", 98, "USUAN1900019"),
  macLeodTrack("tafi-maradi-no-voice", "tafi-maradi-no-voice.mp3", "Tafi Maradi no voice", 133, "USUAN1100740"),
  macLeodTrack("thunderhead", "thunderhead.mp3", "Thunderhead", 83, "USUAN1100596"),
  macLeodTrack("firesong", "firesong.mp3", "Firesong", 93, "USUAN1100598"),
  macLeodTrack("journey-to-ascend", "journey-to-ascend.mp3", "Journey To Ascend", 116, "USUAN2200001"),
  macLeodTrack("tikopia", "tikopia.mp3", "Tikopia", 133, "USUAN1100827"),
  macLeodTrack("kumasi-groove", "kumasi-groove.mp3", "Kumasi Groove", 110, "USUAN1100183"),
  macLeodTrack("dentaneosuchus-hunt", "dentaneosuchus-hunt.mp3", "Dentaneosuchus Hunt", 114, "USUAN2500003"),
  macLeodTrack("level-up", "level-up.mp3", "Level Up", 114, "USUAN1500023"),
  macLeodTrack("night-in-venice", "night-in-venice.mp3", "Night in Venice", 114, "USUAN1900056"),
  macLeodTrack("expeditionary", "expeditionary.mp3", "Expeditionary", 114, "USUAN1100436"),
  macLeodTrack(
    "devastation-and-revenge",
    "devastation-and-revenge.mp3",
    "Devastation and Revenge",
    114,
    "USUAN1100694",
  ),
  macLeodTrack("street-party", "street-party.mp3", "Street Party", 114, "USUAN1700087"),
  macLeodTrack("new-friendly", "new-friendly.mp3", "New Friendly", 114, "USUAN1200112"),
  macLeodTrack("adventure-meme", "adventure-meme.mp3", "Adventure Meme", 114, "USUAN1400057"),
  macLeodTrack("umbrella-pants", "umbrella-pants.mp3", "Umbrella Pants", 114, "USUAN1100636"),
  fmaTrack(
    "sitario",
    "sitario.mp3",
    "Sitario",
    "Drake Stafford",
    114,
    "https://freemusicarchive.org/music/Drake_Stafford/single/sitario-114bpm-fmmp3/",
  ),
  fmaTrack(
    "cyberia",
    "cyberia.mp3",
    "Cyberia",
    "JMHBM",
    114,
    "https://freemusicarchive.org/music/beat-mekanik/euphoria/cyberia/",
  ),
  macLeodTrack("light-sting", "light-sting.mp3", "Light Sting", 114, "USUAN1100433"),
  macLeodTrack("spy-groove", "spy-groove.mp3", "Spy Groove", 115, "USUAN1100372"),
  macLeodTrack("misuse", "misuse.mp3", "Misuse", 115, "USUAN1100155"),
  macLeodTrack("go-cart", "go-cart.mp3", "Go Cart", 115, "USUAN1300006"),
  macLeodTrack("dubakupado", "dubakupado.mp3", "Dubakupado", 115, "USUAN1100834"),
  macLeodTrack("funky-chunk", "funky-chunk.mp3", "Funky Chunk", 115, "USUAN1500054"),
  macLeodTrack("celebration", "celebration.mp3", "Celebration", 115, "USUAN1900023"),
  macLeodTrack("on-hold-for-you", "on-hold-for-you.mp3", "On Hold for You", 115, "USUAN2000019"),
  macLeodTrack("disco-medusae", "disco-medusae.mp3", "Disco Medusae", 115, "USUAN1500041"),
  macLeodTrack(
    "no-frills-comparsa",
    "no-frills-comparsa.mp3",
    "No Frills Comparsa",
    115,
    "USUAN1100285",
  ),
  macLeodTrack("kool-kats", "kool-kats.mp3", "Kool Kats", 113, "USUAN1100601"),
  macLeodTrack("protofunk", "protofunk.mp3", "Protofunk", 113, "USUAN1100103"),
  macLeodTrack(
    "ancient-mystery-waltz-allegro",
    "ancient-mystery-waltz-allegro.mp3",
    "Ancient Mystery Waltz (Allegro)",
    113,
    "USUAN2100005",
  ),
  macLeodTrack("bump-in-the-night", "bump-in-the-night.mp3", "Bump in the Night", 113, "USUAN1100789"),
  macLeodTrack("morgana-rides", "morgana-rides.mp3", "Morgana Rides", 116, "USUAN1800010"),
  macLeodTrack("rocket", "rocket.mp3", "Rocket", 116, "USUAN1100568"),
  macLeodTrack("artifact", "artifact.mp3", "Artifact", 116, "USUAN1100324"),
  macLeodTrack("bass-vibes", "bass-vibes.mp3", "Bass Vibes", 116, "USUAN1100462"),
  macLeodTrack("rock-hybrid", "rock-hybrid.mp3", "Rock Hybrid", 116, "USUAN1100094"),
  macLeodTrack(
    "darkening-developments",
    "darkening-developments.mp3",
    "Darkening Developments",
    116,
    "USUAN1100267",
  ),
  macLeodTrack("babylon", "babylon.mp3", "Babylon", 104, "USUAN1100314"),
  macLeodTrack("east-of-tunesia", "east-of-tunesia.mp3", "East of Tunesia", 105, "USUAN1100246"),
  macLeodTrack("ibn-al-noor", "ibn-al-noor.mp3", "Ibn Al-Noor", 100, "USUAN1100706"),
  macLeodTrack("zanzibar", "zanzibar.mp3", "Zanzibar", 105, "USUAN1500006"),
  macLeodTrack("black-bird", "black-bird.mp3", "Black Bird", 108, "USUAN1100599"),
  macLeodTrack("legend-of-one", "legend-of-one.mp3", "Legend of One", 90, "USUAN1100177"),
  macLeodTrack("halls-of-the-undead", "halls-of-the-undead.mp3", "Halls of the Undead", 90, "USUAN1100355"),
  macLeodTrack("jalandhar", "jalandhar.mp3", "Jalandhar", 81, "USUAN1400018"),
  macLeodTrack("arid-foothills", "arid-foothills.mp3", "Arid Foothills", 85, "USUAN1100437"),
  macLeodTrack("heavy-heart", "heavy-heart.mp3", "Heavy Heart", 110, "USUAN1600002"),
  macLeodTrack("disco-con-tutti", "disco-con-tutti.mp3", "Disco con Tutti", 115, "USUAN1200091"),
  macLeodTrack("chill", "chill.mp3", "Chill", 120, "USUAN1100375"),
  macLeodTrack("double-drift", "double-drift.mp3", "Double Drift", 90, "USUAN1100254"),
  macLeodTrack("hard-boiled", "hard-boiled.mp3", "Hard Boiled", 126, "USUAN1700076"),
  macLeodTrack("spy-glass", "spy-glass.mp3", "Spy Glass", 110, "USUAN1500058"),
  macLeodTrack("twisting", "twisting.mp3", "Twisting", 108, "USUAN1800009"),
  macLeodTrack("invariance", "invariance.mp3", "Invariance", 108, "USUAN1100847"),
  macLeodTrack("blue-scorpion", "blue-scorpion.mp3", "Blue Scorpion", 130, "USUAN1100304"),
  macLeodTrack("rising-game", "rising-game.mp3", "Rising Game", 112, "USUAN1100593"),
  macLeodTrack(
    "final-battle-of-the-dark-wizards",
    "final-battle-of-the-dark-wizards.mp3",
    "Final Battle of the Dark Wizards",
    112,
    "USUAN1500085",
  ),
  macLeodTrack("southern-gothic", "southern-gothic.mp3", "Southern Gothic", 126, "USUAN2300004"),
  macLeodTrack("deadly-roulette", "deadly-roulette.mp3", "Deadly Roulette", 104, "USUAN1600033"),
  macLeodTrack("andreas-theme", "andreas-theme.mp3", "Andreas Theme", 90, "USUAN1700080"),
  macLeodTrack("one-sly-move", "one-sly-move.mp3", "One Sly Move", 95, "USUAN1100521"),
  macLeodTrack("lobby-time", "lobby-time.mp3", "Lobby Time", 128, "USUAN1600054"),
  macLeodTrack("mesmerizing-galaxy", "mesmerizing-galaxy.mp3", "Mesmerizing Galaxy", 124, "USUAN2300011"),
  macLeodTrack("perigrine-grandeur", "perigrine-grandeur.mp3", "Perigrine Grandeur", 122, "USUAN1100114"),
  macLeodTrack("firmament", "firmament.mp3", "Firmament", 130, "USUAN1100480"),
  macLeodTrack("griphop", "griphop.mp3", "Griphop", 90, "USUAN1100413"),
  macLeodTrack("return-of-the-mummy", "return-of-the-mummy.mp3", "Return of the Mummy", 140, "USUAN1700046"),
];

export const PLAYLIST_IDS: readonly string[] = PLAYLIST.map((entry) => entry.id);

export function trackById(id: string): PlaylistTrack {
  const found = PLAYLIST.find((entry) => entry.id === id);
  if (!found) {
    throw new Error(`unknown playlist track: ${id}`);
  }
  return found;
}

export function trackUrl(entry: PlaylistTrack, baseUrl: string): string {
  return `${baseUrl}audio/${entry.file}`;
}
