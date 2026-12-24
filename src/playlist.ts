export const CC_BY_4_LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/";
export const INCOMPETECH_SOURCE_URL = "https://incompetech.com/music/royalty-free/";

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

function macLeodCredit(title: string): string {
  return `"${title}" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License ${CC_BY_4_LICENSE_URL}`;
}

function track(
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
    credit: macLeodCredit(title),
  };
}

export const PLAYLIST: readonly PlaylistTrack[] = [
  track("arcane", "arcane.mp3", "Arcane", 93, "USUAN1100831"),
  track("rite-of-passage", "rite-of-passage.mp3", "Rite of Passage", 126, "USUAN1100829"),
  track("lotus", "lotus.mp3", "Lotus", 98, "USUAN1900019"),
  track("tafi-maradi-no-voice", "tafi-maradi-no-voice.mp3", "Tafi Maradi no voice", 133, "USUAN1100740"),
  track("thunderhead", "thunderhead.mp3", "Thunderhead", 83, "USUAN1100596"),
  track("firesong", "firesong.mp3", "Firesong", 93, "USUAN1100598"),
  track("journey-to-ascend", "journey-to-ascend.mp3", "Journey To Ascend", 116, "USUAN2200001"),
  track("tikopia", "tikopia.mp3", "Tikopia", 133, "USUAN1100827"),
  track("kumasi-groove", "kumasi-groove.mp3", "Kumasi Groove", 110, "USUAN1100183"),
  track("dentaneosuchus-hunt", "dentaneosuchus-hunt.mp3", "Dentaneosuchus Hunt", 114, "USUAN2500003"),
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
