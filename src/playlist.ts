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
