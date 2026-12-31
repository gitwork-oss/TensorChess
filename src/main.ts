import "./style.css";
import {
  ACESFilmicToneMapping,
  AmbientLight,
  DirectionalLight,
  HemisphereLight,
  CanvasTexture,
  Color,
  LinearFilter,
  PerspectiveCamera,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  COPY,
  cellKey,
  legalCommands,
  legalMovesFor,
  pieceAt,
  sameCell,
  rankGame,
  type CellId,
  type Command,
  type GameState,
  type PlayerId,
} from "../engine/src/index.ts";
import {
  BrowserLanTransport,
  ContestSession,
  LocalMatchSession,
  PagesLanBridge,
  canControlSeat,
  createMatchRepository,
  inviteFromLocationHash,
  inviteLink,
  lanSocketUrl,
  readLanInfo,
  turnStatusLine,
  type SessionSnapshot,
} from "./match/index.ts";
import { pagesJoinUrl, preferredLanJoinUrl, usesBrowserPeerRelay } from "./lanAccess.ts";
import {
  defaultLanChampionName,
  resolveLanChampionName,
  type LanSetupIntent,
} from "./lanSetup.ts";
import { LanMatchSession } from "./match/lanSession.ts";
import { peerChatLog, peerChatWarn } from "./match/peerChatDebug.ts";
import { PeerChatSession } from "./match/peerChat.ts";
import { PeerSignalingBridge } from "./match/peerSignaling.ts";
import { PeerChatPanel } from "./peerChatPanel.ts";
import { bootAmbience, mountAmbience, refreshAmbienceCopy } from "./ambience.ts";
import { bindButtonPress } from "./buttonPress.ts";
import { syncLobbyChoiceButton } from "./lobbyChoice.ts";
import {
  cameraDistanceForViewport,
  isCompactViewport,
  isMatchEndedPlay,
  playHint,
  scrollOracleGodsIntoView,
} from "./layout.ts";
import {
  FACE_GODS,
  favorShare,
  godImpact,
  godImpactBanner,
  omenBetween,
  templeCounts,
} from "./olympus.ts";
import { GodSignature } from "./godMoves.ts";
import {
  applyPresentationPoses,
  cellFromObject,
  createTetrahedralBoard,
  formatCell,
  setBoardHighlights,
  syncPieces,
} from "./board.ts";
import { easeCameraPosition, followCameraPosition } from "./pieceMotion.ts";
import {
  CPU_POLL_MS,
  CPU_THINK_MS,
  CameraFollowGate,
  ORACLE_STEP_MS,
  PLAY_BEAT_MS,
  PRESENTATION_WATCHDOG_MS,
  PlayPresenter,
  playerViewFace,
  presentationDuration,
} from "./playPresentation.ts";
import {
  GodFavorPolicy,
  GreedyScorePolicy,
  SimulationRunner,
  assertCpuDifficulty,
  cpuDifficultyOrDefault,
  cpuPolicyForDifficulty,
  oracleDecision,
  oracleFailOmen,
  oracleSeekingLabel,
  type CpuDifficulty,
} from "./sim/index.ts";
import { lobbyOverlayOpen, sanctuaryReturnVisible } from "./sanctuary.ts";
import { loadStageSeal, paintStageBackdrop } from "./stageBackdrop.ts";
import { THEME } from "./theme.ts";
import { KOFI_SUPPORT_URL } from "./support.ts";
import {
  LOCALES,
  bootLocale,
  catalogFor,
  chooseLocale,
  currentLocale,
  displaySeatName,
  godDomain,
  htmlLang,
  t,
  type AppLocale,
} from "./i18n/index.ts";
import {
  howItWorksCopyFrom,
  isHowItWorksOpen,
  paintHowItWorks,
  setHowItWorksOpen,
  type HowItWorksNodes,
} from "./howItWorks.ts";
import { TutorialController } from "./tutorial/controller.ts";
import {
  isTutorialBuyCommand,
  isTutorialTwistCommand,
} from "./tutorial/opening.ts";
import {
  paintTutorialCoach,
  setTutorialCoachVisible,
  type TutorialCoachNodes,
} from "./tutorial/tutorialCoach.ts";
import { paintGitworkCopyright } from "./footer.ts";
import {
  fetchPlayCountTotal,
  finishedPlayReport,
  forgetPendingPlay,
  paintPlayCount,
  readPendingPlays,
  readReportedPlayIds,
  rememberPendingPlay,
  rememberReportedPlayId,
  reportFinishedPlay,
  type PlayCountReport,
} from "./playCount.ts";
import { paintProductHuntBadge } from "./productHuntBadge.ts";
import {
  isPrivacyOpen,
  paintPrivacy,
  privacyCopyFrom,
  setPrivacyOpen,
  type PrivacyNodes,
} from "./privacy.ts";
import {
  canExportMatchTranscript,
  exportMatchTranscript,
  transcriptJsonString,
} from "./match/transcript.ts";
import {
  downloadTranscriptJson,
  isTranscriptOpen,
  paintTranscriptOverlay,
  setTranscriptOpen,
  transcriptOverlayCopyFrom,
  type TranscriptOverlayNodes,
} from "./transcriptOverlay.ts";
import appPackage from "../package.json";
import type { LocalMatch } from "./match/types.ts";

bootLocale(localStorage);
void bootAmbience();

const canvasEl = document.querySelector<HTMLCanvasElement>("#board");
const appEl = document.querySelector<HTMLDivElement>("#app");
const hudEl = document.querySelector<HTMLElement>("#hud");
const hudToggleEl = document.querySelector<HTMLButtonElement>("#hud-toggle");
const hintEl = document.querySelector<HTMLParagraphElement>("#hint");
const omenEl = document.querySelector<HTMLParagraphElement>("#omen");
const phaseEl = document.querySelector<HTMLParagraphElement>("#phase");
const statusEl = document.querySelector<HTMLParagraphElement>("#status");
const scoreEl = document.querySelector<HTMLParagraphElement>("#score");
const rankEl = document.querySelector<HTMLParagraphElement>("#rank");
const affectEl = document.querySelector<HTMLParagraphElement>("#affect");
const selectionEl = document.querySelector<HTMLParagraphElement>("#selection");
const templesEl = document.querySelector<HTMLDivElement>("#temples");
const favorWhiteRowEl = document.querySelector<HTMLElement>("#favor-white-row");
const favorBlackRowEl = document.querySelector<HTMLElement>("#favor-black-row");
const favorWhiteEl = document.querySelector<HTMLElement>("#favor-white");
const favorBlackEl = document.querySelector<HTMLElement>("#favor-black");
const favorWhiteNEl = document.querySelector<HTMLSpanElement>("#favor-white-n");
const favorBlackNEl = document.querySelector<HTMLSpanElement>("#favor-black-n");
const actionsEl = document.querySelector<HTMLDivElement>("#actions");
const infinityEl = document.querySelector<HTMLButtonElement>("#infinity");
const infinityCanvasEl = document.querySelector<HTMLCanvasElement>("#infinity-curve");
const volumeEl = document.querySelector<HTMLInputElement>("#bgm-volume");
const bgmPrevEl = document.querySelector<HTMLButtonElement>("#bgm-prev");
const bgmNextEl = document.querySelector<HTMLButtonElement>("#bgm-next");
const lobbyEl = document.querySelector<HTMLElement>("#lobby");
const leaveSanctuaryEl = document.querySelector<HTMLButtonElement>("#leave-sanctuary");
const leaveSanctuaryLabelEl = document.querySelector<HTMLElement>("#leave-sanctuary-label");
const sanctuaryReturnEl = document.querySelector<HTMLButtonElement>("#sanctuary-return");
const startTutorialEl = document.querySelector<HTMLButtonElement>("#start-tutorial");
const startSimEl = document.querySelector<HTMLButtonElement>("#start-sim");
const startCpuEl = document.querySelector<HTMLButtonElement>("#start-cpu");
const hostLanEl = document.querySelector<HTMLButtonElement>("#host-lan");
const joinLanEl = document.querySelector<HTMLButtonElement>("#join-lan");
const lanEntryEl = document.querySelector<HTMLElement>("#lan-entry");
const lanSetupEl = document.querySelector<HTMLElement>("#lan-setup");
const lanNameEl = document.querySelector<HTMLInputElement>("#lan-name");
const lanNameLabelEl = document.querySelector<HTMLElement>("#lan-name-label");
const lanSetupConfirmEl = document.querySelector<HTMLButtonElement>("#lan-setup-confirm");
const lanSetupCancelEl = document.querySelector<HTMLButtonElement>("#lan-setup-cancel");
const roomCodeEl = document.querySelector<HTMLInputElement>("#room-code");
const roomCodeLabelEl = document.querySelector<HTMLElement>("#room-code-label");
const lanInviteLabelEl = document.querySelector<HTMLElement>("#lan-invite-label");
const lanPasteInviteLabelEl = document.querySelector<HTMLElement>("#lan-paste-invite-label");
const lanInviteEl = document.querySelector<HTMLTextAreaElement>("#lan-invite");
const lanGuestHandshakeEl = document.querySelector<HTMLElement>("#lan-guest-handshake");
const lanGuestAnswerHintEl = document.querySelector<HTMLParagraphElement>("#lan-guest-answer-hint");
const lanGuestAnswerLabelEl = document.querySelector<HTMLElement>("#lan-guest-answer-label");
const lanGuestAnswerEl = document.querySelector<HTMLTextAreaElement>("#lan-guest-answer");
const lanCopyAnswerEl = document.querySelector<HTMLButtonElement>("#lan-copy-answer");
const lanGuestCancelEl = document.querySelector<HTMLButtonElement>("#lan-guest-cancel");
const lanNoteEl = document.querySelector<HTMLParagraphElement>("#lan-note");
const lanPanelEl = document.querySelector<HTMLElement>("#lan-panel");
const lanWaitingEl = document.querySelector<HTMLElement>("#lan-waiting");
const lanRoomEl = document.querySelector<HTMLParagraphElement>("#lan-room");
const lanJoinHintEl = document.querySelector<HTMLParagraphElement>("#lan-join-hint");
const lanHostTabEl = document.querySelector<HTMLParagraphElement>("#lan-host-tab");
const lanHostHandshakeEl = document.querySelector<HTMLElement>("#lan-host-handshake");
const lanInviteHintEl = document.querySelector<HTMLParagraphElement>("#lan-invite-hint");
const lanInviteFieldLabelEl = document.querySelector<HTMLElement>("#lan-invite-field-label");
const lanHostInviteEl = document.querySelector<HTMLTextAreaElement>("#lan-host-invite");
const lanCopyInviteEl = document.querySelector<HTMLButtonElement>("#lan-copy-invite");
const lanCopyInviteLinkEl = document.querySelector<HTMLButtonElement>("#lan-copy-invite-link");
const lanAnswerHintEl = document.querySelector<HTMLParagraphElement>("#lan-answer-hint");
const lanAnswerLabelEl = document.querySelector<HTMLElement>("#lan-answer-label");
const lanAnswerEl = document.querySelector<HTMLTextAreaElement>("#lan-answer");
const lanAcceptAnswerEl = document.querySelector<HTMLButtonElement>("#lan-accept-answer");
const lanWaitingCopyEl = document.querySelector<HTMLParagraphElement>("#lan-waiting-copy");
const lanCancelEl = document.querySelector<HTMLButtonElement>("#lan-cancel");
const oraclePickerEl = document.querySelector<HTMLDivElement>("#oracle-picker");
const oracleTitleEl = document.querySelector<HTMLParagraphElement>("#oracle-title");
const oracleGodsEl = document.querySelector<HTMLDivElement>("#oracle-gods");
const oracleCancelEl = document.querySelector<HTMLButtonElement>("#oracle-cancel");
const cpuPickerEl = document.querySelector<HTMLDivElement>("#cpu-picker");
const cpuDifficultyTitleEl = document.querySelector<HTMLParagraphElement>("#cpu-difficulty-title");
const cpuDiffEasyEl = document.querySelector<HTMLButtonElement>("#cpu-diff-easy");
const cpuDiffMediumEl = document.querySelector<HTMLButtonElement>("#cpu-diff-medium");
const cpuDiffHardEl = document.querySelector<HTMLButtonElement>("#cpu-diff-hard");
const cpuDiffHardPlusEl = document.querySelector<HTMLButtonElement>("#cpu-diff-hard-plus");
const cpuTitleEl = document.querySelector<HTMLParagraphElement>("#cpu-title");
const cpuWhiteEl = document.querySelector<HTMLButtonElement>("#cpu-white");
const cpuBlackEl = document.querySelector<HTMLButtonElement>("#cpu-black");
const cpuCancelEl = document.querySelector<HTMLButtonElement>("#cpu-cancel");
const savedMatchesEl = document.querySelector<HTMLDivElement>("#saved-matches");
const lobbyReturnEl = document.querySelector<HTMLButtonElement>("#lobby-return");
const transcriptOpenEl = document.querySelector<HTMLButtonElement>("#transcript-open");
const peerChatRootEl = document.querySelector<HTMLElement>("#peer-chat");
const simToggleEl = document.querySelector<HTMLButtonElement>("#sim-toggle");
const languageSwitcherEl = document.querySelector<HTMLElement>("#language-switcher");
const gitworkCopyrightEl = document.querySelector<HTMLAnchorElement>("#gitwork-copyright");
const playCountEl = document.querySelector<HTMLElement>("#play-count");
const siteFooterEl = document.querySelector<HTMLElement>(".site-footer");
const howLinkEl = document.querySelector<HTMLButtonElement>("#how-link");
const howIconEl = document.querySelector<HTMLButtonElement>("#how-icon");
const howRootEl = document.querySelector<HTMLElement>("#how-it-works");
const howCloseEl = document.querySelector<HTMLButtonElement>("#how-close");
const howCardEl = document.querySelector<HTMLElement>("#how-it-works .how-card");
const howKickerEl = document.querySelector<HTMLElement>("#how-kicker");
const howTitleEl = document.querySelector<HTMLElement>("#how-title");
const howLedeEl = document.querySelector<HTMLElement>("#how-lede");
const howLaw1KickerEl = document.querySelector<HTMLElement>("#how-law1-kicker");
const howLaw1LeadEl = document.querySelector<HTMLElement>("#how-law1-lead");
const howLaw1BodyEl = document.querySelector<HTMLElement>("#how-law1-body");
const howLaw2KickerEl = document.querySelector<HTMLElement>("#how-law2-kicker");
const howLaw2LeadEl = document.querySelector<HTMLElement>("#how-law2-lead");
const howLaw2BodyEl = document.querySelector<HTMLElement>("#how-law2-body");
const howLaw3KickerEl = document.querySelector<HTMLElement>("#how-law3-kicker");
const howLaw3LeadEl = document.querySelector<HTMLElement>("#how-law3-lead");
const howLaw3BodyEl = document.querySelector<HTMLElement>("#how-law3-body");
const howPlayTitleEl = document.querySelector<HTMLElement>("#how-play-title");
const howPlayBodyEl = document.querySelector<HTMLElement>("#how-play-body");
const howTurnTitleEl = document.querySelector<HTMLElement>("#how-turn-title");
const howTurnChessEl = document.querySelector<HTMLElement>("#how-turn-chess");
const howTurnBuyEl = document.querySelector<HTMLElement>("#how-turn-buy");
const howTurnTwistEl = document.querySelector<HTMLElement>("#how-turn-twist");
const howWinTitleEl = document.querySelector<HTMLElement>("#how-win-title");
const howWinBodyEl = document.querySelector<HTMLElement>("#how-win-body");
const howEconomyTitleEl = document.querySelector<HTMLElement>("#how-economy-title");
const howEconomyBodyEl = document.querySelector<HTMLElement>("#how-economy-body");
const howLifeTitleEl = document.querySelector<HTMLElement>("#how-life-title");
const howLifeBodyEl = document.querySelector<HTMLElement>("#how-life-body");
const howOlympusTitleEl = document.querySelector<HTMLElement>("#how-olympus-title");
const howOlympusBodyEl = document.querySelector<HTMLElement>("#how-olympus-body");
const howGodsTitleEl = document.querySelector<HTMLElement>("#how-gods-title");
const howAresLineEl = document.querySelector<HTMLElement>("#how-ares-line");
const howAphroditeLineEl = document.querySelector<HTMLElement>("#how-aphrodite-line");
const howAthenaLineEl = document.querySelector<HTMLElement>("#how-athena-line");
const howZeusLineEl = document.querySelector<HTMLElement>("#how-zeus-line");
const howModesTitleEl = document.querySelector<HTMLElement>("#how-modes-title");
const tutorialCoachRootEl = document.querySelector<HTMLElement>("#tutorial-coach");
const tutorialProgressEl = document.querySelector<HTMLElement>("#tutorial-progress");
const tutorialTitleEl = document.querySelector<HTMLElement>("#tutorial-title");
const tutorialBodyEl = document.querySelector<HTMLElement>("#tutorial-body");
const tutorialContinueEl = document.querySelector<HTMLButtonElement>("#tutorial-continue");
const tutorialPlayCpuEl = document.querySelector<HTMLButtonElement>("#tutorial-play-cpu");
const tutorialExitEl = document.querySelector<HTMLButtonElement>("#tutorial-exit");
const tutorialCoachCommandsEl = document.querySelector<HTMLDivElement>("#tutorial-coach-commands");
const howOracleBodyEl = document.querySelector<HTMLElement>("#how-oracle-body");
const howCpuBodyEl = document.querySelector<HTMLElement>("#how-cpu-body");
const howLanBodyEl = document.querySelector<HTMLElement>("#how-lan-body");
const privacyRootEl = document.querySelector<HTMLElement>("#privacy-policy");
const privacyCloseEl = document.querySelector<HTMLButtonElement>("#privacy-close");
const privacyCardEl = document.querySelector<HTMLElement>("#privacy-policy .privacy-card");
const privacyLinkEl = document.querySelector<HTMLButtonElement>("#privacy-link");
const privacyKickerEl = document.querySelector<HTMLElement>("#privacy-kicker");
const privacyTitleEl = document.querySelector<HTMLElement>("#privacy-title");
const privacyUpdatedEl = document.querySelector<HTMLElement>("#privacy-updated");
const privacyIntroEl = document.querySelector<HTMLElement>("#privacy-intro");
const privacyLocalTitleEl = document.querySelector<HTMLElement>("#privacy-local-title");
const privacyLocalBodyEl = document.querySelector<HTMLElement>("#privacy-local-body");
const privacyPagesTitleEl = document.querySelector<HTMLElement>("#privacy-pages-title");
const privacyPagesBodyEl = document.querySelector<HTMLElement>("#privacy-pages-body");
const privacyLanTitleEl = document.querySelector<HTMLElement>("#privacy-lan-title");
const privacyLanBodyEl = document.querySelector<HTMLElement>("#privacy-lan-body");
const privacyThirdTitleEl = document.querySelector<HTMLElement>("#privacy-third-title");
const privacyThirdIntroEl = document.querySelector<HTMLElement>("#privacy-third-intro");
const privacyThird1El = document.querySelector<HTMLElement>("#privacy-third-1");
const privacyThird2El = document.querySelector<HTMLElement>("#privacy-third-2");
const privacyThird3El = document.querySelector<HTMLElement>("#privacy-third-3");
const privacyThird4El = document.querySelector<HTMLElement>("#privacy-third-4");
const privacyAnalyticsTitleEl = document.querySelector<HTMLElement>("#privacy-analytics-title");
const privacyAnalyticsBodyEl = document.querySelector<HTMLElement>("#privacy-analytics-body");
const privacyChoicesTitleEl = document.querySelector<HTMLElement>("#privacy-choices-title");
const privacyChoice1El = document.querySelector<HTMLElement>("#privacy-choice-1");
const privacyChoice2El = document.querySelector<HTMLElement>("#privacy-choice-2");
const privacyChoice3El = document.querySelector<HTMLElement>("#privacy-choice-3");
const privacyChoicesOutroEl = document.querySelector<HTMLElement>("#privacy-choices-outro");
const privacyContactTitleEl = document.querySelector<HTMLElement>("#privacy-contact-title");
const privacyContactBeforeEl = document.querySelector<HTMLElement>("#privacy-contact-before");
const privacySecurityLinkEl = document.querySelector<HTMLAnchorElement>("#privacy-security-link");
const privacyContactMidEl = document.querySelector<HTMLElement>("#privacy-contact-mid");
const privacyContactEmailEl = document.querySelector<HTMLAnchorElement>("#privacy-contact-email");
const transcriptRootEl = document.querySelector<HTMLElement>("#transcript");
const transcriptCloseEl = document.querySelector<HTMLButtonElement>("#transcript-close");
const transcriptCardEl = document.querySelector<HTMLElement>("#transcript .transcript-card");
const transcriptKickerEl = document.querySelector<HTMLElement>("#transcript-kicker");
const transcriptTitleEl = document.querySelector<HTMLElement>("#transcript-title");
const transcriptBodyEl = document.querySelector<HTMLElement>("#transcript-body");
const transcriptCopyTextEl = document.querySelector<HTMLButtonElement>("#transcript-copy-text");
const transcriptCopyJsonEl = document.querySelector<HTMLButtonElement>("#transcript-copy-json");
const transcriptDownloadEl = document.querySelector<HTMLButtonElement>("#transcript-download");
const productHuntLinkEl = document.querySelector<HTMLAnchorElement>("#product-hunt-link");
const productHuntBadgeEl = document.querySelector<HTMLImageElement>("#product-hunt-badge");
const productHuntFallbackEl = document.querySelector<HTMLElement>("#product-hunt-fallback");
const kofiLinkEl = document.querySelector<HTMLAnchorElement>("#kofi-link");
const kofiLabelEl = document.querySelector<HTMLElement>("#kofi-label");
const githubLinkEl = document.querySelector<HTMLAnchorElement>("#github-link");
const lobbyEyebrowEl = document.querySelector<HTMLElement>("#lobby-eyebrow");
const lobbyBlurbEl = document.querySelector<HTMLElement>("#lobby-blurb");
const lobbySavedEl = document.querySelector<HTMLElement>("#lobby-saved");
const favorWhiteLabelEl = document.querySelector<HTMLElement>("#favor-white-label");
const favorBlackLabelEl = document.querySelector<HTMLElement>("#favor-black-label");
const volumeLabelEl = document.querySelector<HTMLElement>("#volume-label");
const infinityCreditEl = document.querySelector<HTMLElement>("#infinity-credit");
const metaDescriptionEl = document.querySelector<HTMLMetaElement>('meta[name="description"]');

if (
  !canvasEl ||
  !appEl ||
  !hudEl ||
  !hudToggleEl ||
  !hintEl ||
  !omenEl ||
  !phaseEl ||
  !statusEl ||
  !scoreEl ||
  !rankEl ||
  !affectEl ||
  !selectionEl ||
  !templesEl ||
  !favorWhiteRowEl ||
  !favorBlackRowEl ||
  !favorWhiteEl ||
  !favorBlackEl ||
  !favorWhiteNEl ||
  !favorBlackNEl ||
  !actionsEl ||
  !infinityEl ||
  !infinityCanvasEl ||
  !volumeEl ||
  !bgmPrevEl ||
  !bgmNextEl ||
  !lobbyEl ||
  !leaveSanctuaryEl ||
  !leaveSanctuaryLabelEl ||
  !sanctuaryReturnEl ||
  !startTutorialEl ||
  !startSimEl ||
  !startCpuEl ||
  !hostLanEl ||
  !joinLanEl ||
  !lanEntryEl ||
  !lanSetupEl ||
  !lanNameEl ||
  !lanNameLabelEl ||
  !lanSetupConfirmEl ||
  !lanSetupCancelEl ||
  !roomCodeEl ||
  !roomCodeLabelEl ||
  !lanInviteLabelEl ||
  !lanPasteInviteLabelEl ||
  !lanInviteEl ||
  !lanGuestHandshakeEl ||
  !lanGuestAnswerHintEl ||
  !lanGuestAnswerLabelEl ||
  !lanGuestAnswerEl ||
  !lanCopyAnswerEl ||
  !lanGuestCancelEl ||
  !lanNoteEl ||
  !lanPanelEl ||
  !lanWaitingEl ||
  !lanRoomEl ||
  !lanJoinHintEl ||
  !lanHostTabEl ||
  !lanHostHandshakeEl ||
  !lanInviteHintEl ||
  !lanInviteFieldLabelEl ||
  !lanHostInviteEl ||
  !lanCopyInviteEl ||
  !lanCopyInviteLinkEl ||
  !lanAnswerHintEl ||
  !lanAnswerLabelEl ||
  !lanAnswerEl ||
  !lanAcceptAnswerEl ||
  !lanWaitingCopyEl ||
  !lanCancelEl ||
  !oraclePickerEl ||
  !oracleTitleEl ||
  !oracleGodsEl ||
  !oracleCancelEl ||
  !cpuPickerEl ||
  !cpuDifficultyTitleEl ||
  !cpuDiffEasyEl ||
  !cpuDiffMediumEl ||
  !cpuDiffHardEl ||
  !cpuDiffHardPlusEl ||
  !cpuTitleEl ||
  !cpuWhiteEl ||
  !cpuBlackEl ||
  !cpuCancelEl ||
  !savedMatchesEl ||
  !lobbyReturnEl ||
  !transcriptOpenEl ||
  !peerChatRootEl ||
  !simToggleEl ||
  !languageSwitcherEl ||
  !gitworkCopyrightEl ||
  !playCountEl ||
  !siteFooterEl ||
  !howLinkEl ||
  !howIconEl ||
  !howRootEl ||
  !howCloseEl ||
  !howCardEl ||
  !howKickerEl ||
  !howTitleEl ||
  !howLedeEl ||
  !howLaw1KickerEl ||
  !howLaw1LeadEl ||
  !howLaw1BodyEl ||
  !howLaw2KickerEl ||
  !howLaw2LeadEl ||
  !howLaw2BodyEl ||
  !howLaw3KickerEl ||
  !howLaw3LeadEl ||
  !howLaw3BodyEl ||
  !howPlayTitleEl ||
  !howPlayBodyEl ||
  !howTurnTitleEl ||
  !howTurnChessEl ||
  !howTurnBuyEl ||
  !howTurnTwistEl ||
  !howWinTitleEl ||
  !howWinBodyEl ||
  !howEconomyTitleEl ||
  !howEconomyBodyEl ||
  !howLifeTitleEl ||
  !howLifeBodyEl ||
  !howOlympusTitleEl ||
  !howOlympusBodyEl ||
  !howGodsTitleEl ||
  !howAresLineEl ||
  !howAphroditeLineEl ||
  !howAthenaLineEl ||
  !howZeusLineEl ||
  !howModesTitleEl ||
  !tutorialCoachRootEl ||
  !tutorialProgressEl ||
  !tutorialTitleEl ||
  !tutorialBodyEl ||
  !tutorialContinueEl ||
  !tutorialPlayCpuEl ||
  !tutorialExitEl ||
  !tutorialCoachCommandsEl ||
  !howOracleBodyEl ||
  !howCpuBodyEl ||
  !howLanBodyEl ||
  !privacyRootEl ||
  !privacyCloseEl ||
  !privacyCardEl ||
  !privacyLinkEl ||
  !privacyKickerEl ||
  !privacyTitleEl ||
  !privacyUpdatedEl ||
  !privacyIntroEl ||
  !privacyLocalTitleEl ||
  !privacyLocalBodyEl ||
  !privacyPagesTitleEl ||
  !privacyPagesBodyEl ||
  !privacyLanTitleEl ||
  !privacyLanBodyEl ||
  !privacyThirdTitleEl ||
  !privacyThirdIntroEl ||
  !privacyThird1El ||
  !privacyThird2El ||
  !privacyThird3El ||
  !privacyThird4El ||
  !privacyAnalyticsTitleEl ||
  !privacyAnalyticsBodyEl ||
  !privacyChoicesTitleEl ||
  !privacyChoice1El ||
  !privacyChoice2El ||
  !privacyChoice3El ||
  !privacyChoicesOutroEl ||
  !privacyContactTitleEl ||
  !privacyContactBeforeEl ||
  !privacySecurityLinkEl ||
  !privacyContactMidEl ||
  !privacyContactEmailEl ||
  !transcriptRootEl ||
  !transcriptCloseEl ||
  !transcriptCardEl ||
  !transcriptKickerEl ||
  !transcriptTitleEl ||
  !transcriptBodyEl ||
  !transcriptCopyTextEl ||
  !transcriptCopyJsonEl ||
  !transcriptDownloadEl ||
  !productHuntLinkEl ||
  !productHuntBadgeEl ||
  !productHuntFallbackEl ||
  !kofiLinkEl ||
  !kofiLabelEl ||
  !githubLinkEl ||
  !lobbyEyebrowEl ||
  !lobbyBlurbEl ||
  !lobbySavedEl ||
  !favorWhiteLabelEl ||
  !favorBlackLabelEl ||
  !volumeLabelEl ||
  !infinityCreditEl ||
  !metaDescriptionEl
) {
  throw new Error("TensorChess markup is missing HUD nodes.");
}

const canvas = canvasEl;
const app = appEl;
const hud = hudEl;
const hudToggle = hudToggleEl;
const hint = hintEl;
const omen = omenEl;
const phase = phaseEl;
const status = statusEl;
const score = scoreEl;
const rank = rankEl;
const affect = affectEl;
const selection = selectionEl;
const temples = templesEl;
const favorWhiteRow = favorWhiteRowEl;
const favorBlackRow = favorBlackRowEl;
const favorWhite = favorWhiteEl;
const favorBlack = favorBlackEl;
const favorWhiteN = favorWhiteNEl;
const favorBlackN = favorBlackNEl;
const actions = actionsEl;
const infinity = infinityEl;
const infinityCanvas = infinityCanvasEl;
const volume = volumeEl;
const bgmPrev = bgmPrevEl;
const bgmNext = bgmNextEl;
const lobby = lobbyEl;
const leaveSanctuary = leaveSanctuaryEl;
const leaveSanctuaryLabel = leaveSanctuaryLabelEl;
const sanctuaryReturn = sanctuaryReturnEl;
const startTutorial = startTutorialEl;
const startSim = startSimEl;
const startCpu = startCpuEl;
const hostLan = hostLanEl;
const joinLan = joinLanEl;
const lanEntry = lanEntryEl;
const lanSetup = lanSetupEl;
const lanName = lanNameEl;
const lanNameLabel = lanNameLabelEl;
const lanSetupConfirm = lanSetupConfirmEl;
const lanSetupCancel = lanSetupCancelEl;
const roomCode = roomCodeEl;
const roomCodeLabel = roomCodeLabelEl;
const lanInviteLabel = lanInviteLabelEl;
const lanPasteInviteLabel = lanPasteInviteLabelEl;
const lanInvite = lanInviteEl;
const lanGuestHandshake = lanGuestHandshakeEl;
const lanGuestAnswerHint = lanGuestAnswerHintEl;
const lanGuestAnswerLabel = lanGuestAnswerLabelEl;
const lanGuestAnswer = lanGuestAnswerEl;
const lanCopyAnswer = lanCopyAnswerEl;
const lanGuestCancel = lanGuestCancelEl;
const lanNote = lanNoteEl;
const lanPanel = lanPanelEl;
const lanWaiting = lanWaitingEl;
const lanRoom = lanRoomEl;
const lanJoinHint = lanJoinHintEl;
const lanHostTab = lanHostTabEl;
const lanHostHandshake = lanHostHandshakeEl;
const lanInviteHint = lanInviteHintEl;
const lanInviteFieldLabel = lanInviteFieldLabelEl;
const lanHostInvite = lanHostInviteEl;
const lanCopyInvite = lanCopyInviteEl;
const lanCopyInviteLink = lanCopyInviteLinkEl;
const lanAnswerHint = lanAnswerHintEl;
const lanAnswerLabel = lanAnswerLabelEl;
const lanAnswer = lanAnswerEl;
const lanAcceptAnswer = lanAcceptAnswerEl;
const lanWaitingCopy = lanWaitingCopyEl;
const lanCancel = lanCancelEl;
const oraclePicker = oraclePickerEl;
const oracleTitle = oracleTitleEl;
const oracleGods = oracleGodsEl;
const oracleCancel = oracleCancelEl;
const cpuPicker = cpuPickerEl;
const cpuDifficultyTitle = cpuDifficultyTitleEl;
const cpuDiffButtons: Readonly<Record<CpuDifficulty, HTMLButtonElement>> = {
  easy: cpuDiffEasyEl,
  medium: cpuDiffMediumEl,
  hard: cpuDiffHardEl,
  hardPlus: cpuDiffHardPlusEl,
};
const cpuTitle = cpuTitleEl;
const cpuWhite = cpuWhiteEl;
const cpuBlack = cpuBlackEl;
const cpuCancel = cpuCancelEl;
const savedMatches = savedMatchesEl;
const lobbyReturn = lobbyReturnEl;
const transcriptOpen = transcriptOpenEl;
const peerChatPanel = new PeerChatPanel({
  root: peerChatRootEl,
  onRetry: () => {
    restartPeerChat();
  },
});
const simToggle = simToggleEl;
const languageSwitcher = languageSwitcherEl;
const gitworkCopyright = gitworkCopyrightEl;
const playCount = playCountEl;
const siteFooter = siteFooterEl;
const howLink = howLinkEl;
const howIcon = howIconEl;
const howRoot = howRootEl;
const howClose = howCloseEl;
const howCard = howCardEl;
const howNodes: HowItWorksNodes = {
  root: howRoot,
  openers: [howLink, howIcon],
  closer: howClose,
  kicker: howKickerEl,
  title: howTitleEl,
  lede: howLedeEl,
  lawKickers: [howLaw1KickerEl, howLaw2KickerEl, howLaw3KickerEl],
  lawLeads: [howLaw1LeadEl, howLaw2LeadEl, howLaw3LeadEl],
  lawBodies: [howLaw1BodyEl, howLaw2BodyEl, howLaw3BodyEl],
  playTitle: howPlayTitleEl,
  playBody: howPlayBodyEl,
  turnTitle: howTurnTitleEl,
  turnChess: howTurnChessEl,
  turnBuy: howTurnBuyEl,
  turnTwist: howTurnTwistEl,
  winTitle: howWinTitleEl,
  winBody: howWinBodyEl,
  economyTitle: howEconomyTitleEl,
  economyBody: howEconomyBodyEl,
  lifeTitle: howLifeTitleEl,
  lifeBody: howLifeBodyEl,
  olympusTitle: howOlympusTitleEl,
  olympusBody: howOlympusBodyEl,
  godsTitle: howGodsTitleEl,
  aresLine: howAresLineEl,
  aphroditeLine: howAphroditeLineEl,
  athenaLine: howAthenaLineEl,
  zeusLine: howZeusLineEl,
  modesTitle: howModesTitleEl,
  oracleBody: howOracleBodyEl,
  cpuBody: howCpuBodyEl,
  lanBody: howLanBodyEl,
};
const tutorialCoachNodes: TutorialCoachNodes = {
  root: tutorialCoachRootEl,
  progress: tutorialProgressEl,
  title: tutorialTitleEl,
  body: tutorialBodyEl,
  continueButton: tutorialContinueEl,
  exitButton: tutorialExitEl,
  playCpuButton: tutorialPlayCpuEl,
};
const tutorialCoachCommands = tutorialCoachCommandsEl;
const privacyRoot = privacyRootEl;
const privacyClose = privacyCloseEl;
const privacyCard = privacyCardEl;
const privacyLink = privacyLinkEl;
const privacyNodes: PrivacyNodes = {
  root: privacyRoot,
  opener: privacyLink,
  closer: privacyClose,
  securityLink: privacySecurityLinkEl,
  kicker: privacyKickerEl,
  title: privacyTitleEl,
  updated: privacyUpdatedEl,
  intro: privacyIntroEl,
  localTitle: privacyLocalTitleEl,
  localBody: privacyLocalBodyEl,
  pagesTitle: privacyPagesTitleEl,
  pagesBody: privacyPagesBodyEl,
  lanTitle: privacyLanTitleEl,
  lanBody: privacyLanBodyEl,
  thirdTitle: privacyThirdTitleEl,
  thirdIntro: privacyThirdIntroEl,
  thirdParties: [
    privacyThird1El,
    privacyThird2El,
    privacyThird3El,
    privacyThird4El,
  ],
  analyticsTitle: privacyAnalyticsTitleEl,
  analyticsBody: privacyAnalyticsBodyEl,
  choicesTitle: privacyChoicesTitleEl,
  choices: [privacyChoice1El, privacyChoice2El, privacyChoice3El],
  choicesOutro: privacyChoicesOutroEl,
  contactTitle: privacyContactTitleEl,
  contactBefore: privacyContactBeforeEl,
  contactLinkLabel: privacySecurityLinkEl,
  contactMid: privacyContactMidEl,
  contactEmail: privacyContactEmailEl,
};
const transcriptRoot = transcriptRootEl;
const transcriptClose = transcriptCloseEl;
const transcriptCard = transcriptCardEl;
const transcriptCopyText = transcriptCopyTextEl;
const transcriptCopyJson = transcriptCopyJsonEl;
const transcriptDownload = transcriptDownloadEl;
const transcriptNodes: TranscriptOverlayNodes = {
  root: transcriptRoot,
  card: transcriptCard,
  closer: transcriptClose,
  kicker: transcriptKickerEl,
  title: transcriptTitleEl,
  body: transcriptBodyEl,
  copyText: transcriptCopyText,
  copyJson: transcriptCopyJson,
  download: transcriptDownload,
};
const APP_VERSION = appPackage.version;
let transcriptPayload: { text: string; json: string } | null = null;
let transcriptSource: LocalMatch | null = null;
const productHuntNodes = {
  link: productHuntLinkEl,
  image: productHuntBadgeEl,
  fallback: productHuntFallbackEl,
};
const kofiLink = kofiLinkEl;
const kofiLabel = kofiLabelEl;
const githubLink = githubLinkEl;
const lobbyEyebrow = lobbyEyebrowEl;
const lobbyBlurb = lobbyBlurbEl;
const lobbySaved = lobbySavedEl;
const favorWhiteLabel = favorWhiteLabelEl;
const favorBlackLabel = favorBlackLabelEl;
const volumeLabel = volumeLabelEl;
const metaDescription = metaDescriptionEl;

const LANGUAGE_SHORT: Record<AppLocale, string> = {
  en: "EN",
  fr: "FR",
  es: "ES",
  zh: "中文",
  ru: "RU",
  pl: "PL",
  el: "EL",
};

const scene = new Scene();
const camera = new PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(1.95, 1.52, 2.12);

const context = canvas.getContext("webgl2", {
  alpha: false,
  antialias: true,
  depth: true,
  stencil: false,
  premultipliedAlpha: true,
  preserveDrawingBuffer: false,
  powerPreference: "default",
  failIfMajorPerformanceCaveat: false,
});
if (!context) {
  throw new Error("WebGL2 is required");
}
const renderer = new WebGLRenderer({ canvas, context, antialias: true, alpha: false });
renderer.setClearColor(THEME.bg, 1);
renderer.outputColorSpace = SRGBColorSpace;
renderer.toneMapping = ACESFilmicToneMapping;
renderer.toneMappingExposure = 1;
scene.background = new Color(THEME.bg);

const stageBackdropCanvas = document.createElement("canvas");
let stageSeal: HTMLImageElement | null = null;
let stageBackdropTexture: CanvasTexture | null = null;

function syncRendererSize(): void {
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function syncStageBackdrop(): void {
  if (!stageSeal) {
    return;
  }
  const previousWidth = stageBackdropCanvas.width;
  const previousHeight = stageBackdropCanvas.height;
  paintStageBackdrop(
    stageBackdropCanvas,
    stageSeal,
    window.innerWidth,
    window.innerHeight,
    renderer.getPixelRatio(),
  );
  const sizeChanged =
    previousWidth !== stageBackdropCanvas.width || previousHeight !== stageBackdropCanvas.height;
  if (!stageBackdropTexture || sizeChanged) {
    stageBackdropTexture?.dispose();
    stageBackdropTexture = new CanvasTexture(stageBackdropCanvas);
    stageBackdropTexture.colorSpace = SRGBColorSpace;
    stageBackdropTexture.minFilter = LinearFilter;
    stageBackdropTexture.magFilter = LinearFilter;
    scene.background = stageBackdropTexture;
    return;
  }
  stageBackdropTexture.needsUpdate = true;
}

syncRendererSize();

void loadStageSeal()
  .then((image) => {
    stageSeal = image;
    syncStageBackdrop();
  })
  .catch((error: unknown) => {
    console.error(error);
  });

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.minDistance = 1.2;
controls.maxDistance = 6;
controls.addEventListener("start", () => {
  cameraFollow.yieldToUser();
});

scene.add(new AmbientLight(0xf4efe4, 0.78));
scene.add(new HemisphereLight(0xf0d78c, 0x0b1020, 0.72));
const keyLight = new DirectionalLight(0xfff1c9, 2.1);
keyLight.position.set(3.2, 4.4, 2.4);
scene.add(keyLight);
const fillLight = new DirectionalLight(0x7aa2d6, 0.42);
fillLight.position.set(-2.6, 0.4, -1.8);
scene.add(fillLight);
const rimLight = new DirectionalLight(0xf4efe4, 0.38);
rimLight.position.set(-1.2, 1.6, 2.8);
scene.add(rimLight);

const { group, cells, pieces } = createTetrahedralBoard();
group.scale.setScalar(1.12);
scene.add(group);
const signature = new GodSignature();
group.add(signature.group);

const raycaster = new Raycaster();
const pointer = new Vector2();
let lanMatch: LanMatchSession | null = null;
let peerChat: PeerChatSession | null = null;
let peerSignaling: PeerSignalingBridge | null = null;
let unsubscribePeerSignal: (() => void) | null = null;
let peerChatRetries = 0;
let peerChatRetryTimer = 0;
let peerChatStopping = false;
const PEER_CHAT_MAX_RETRIES = 3;
let session: ContestSession | null = null;
let sessionBoot: Promise<void> = Promise.resolve();
let sessionBootError: string | null = null;
const browserPeerRelay = usesBrowserPeerRelay(
  window.location.hostname,
  import.meta.env.BASE_URL,
);
let pagesLan: PagesLanBridge | null = null;
let hostInvite = "";
let guestAnswer = "";
let runner: SimulationRunner | null = null;
let snapshot: SessionSnapshot = {
  view: "lobby",
  match: null,
  saved: [],
  lan: null,
  notice: null,
};
let selected: CellId | null = null;
let pointerDown: { x: number; y: number } | null = null;
let simulationMatchId: string | null = null;
let hudOpen = !isCompactViewport(window.innerWidth, window.innerHeight);
let lastCompact: boolean | null = null;
let lastGame: GameState | null = null;
let lastOmenKey = "";
let omenTimer = 0;
let lastEndedMatchId: string | null = null;
let godOmenTimer = 0;
let oracleRecasts = 0;
let oracleRecastTimer = 0;
let oracleHandledMatchId: string | null = null;
let sanctuaryOpen = true;
let lanSetupIntent: LanSetupIntent = "idle";
const CPU_DIFFICULTY_STORAGE_KEY = "tensorchess.cpu.difficulty";
let selectedCpuDifficulty: CpuDifficulty = "medium";
let presentationBusySince = 0;

function readStoredCpuDifficulty(): CpuDifficulty {
  try {
    const raw = localStorage.getItem(CPU_DIFFICULTY_STORAGE_KEY);
    if (raw === null) {
      return "medium";
    }
    return assertCpuDifficulty(raw);
  } catch {
    return "medium";
  }
}

function persistCpuDifficulty(level: CpuDifficulty): void {
  try {
    localStorage.setItem(CPU_DIFFICULTY_STORAGE_KEY, level);
  } catch {
    // Ignore storage failures during lobby selection.
  }
}

function syncCpuDifficultyButtons(): void {
  for (const [level, button] of Object.entries(cpuDiffButtons) as [CpuDifficulty, HTMLButtonElement][]) {
    button.classList.toggle("is-selected", selectedCpuDifficulty === level);
  }
}

function selectCpuDifficulty(level: CpuDifficulty): void {
  selectedCpuDifficulty = level;
  persistCpuDifficulty(level);
  syncCpuDifficultyButtons();
}

const playPresenter = new PlayPresenter();
const cameraFollow = new CameraFollowGate();
let presentedMatchId: string | null = null;
let presentedHistory = 0;
let presentedState: GameState | null = null;
let followFrom: Vector3 | null = null;
let followFace: number | null = null;
let followStartedAt = 0;
let followDuration = 0;

const GOD_DOT_CLASS = ["ares", "aphrodite", "athena", "zeus"] as const;
const ORACLE_RECAST_WAIT_MS = 4200;
const TUTORIAL_OFFERED_STORAGE_KEY = "tensorchess-tutorial-offered";

let tutorialController: TutorialController | null = null;
let tutorialOpponentRunning = false;

function isSimulation(): boolean {
  return snapshot.match?.mode === "simulation";
}

function isTutorial(): boolean {
  return snapshot.match?.mode === "tutorial";
}

function tutorialBoardOpen(): boolean {
  return tutorialController?.allowsBoardInput() ?? false;
}

function tutorialAllowsHudCommands(): boolean {
  return tutorialController?.allowsHudCommands() ?? false;
}

function cpuHumanSeat(): PlayerId | null {
  const match = snapshot.match;
  if (!match || (match.mode !== "cpu" && match.mode !== "tutorial")) {
    return null;
  }
  if (match.humanSeat !== "white" && match.humanSeat !== "black") {
    throw new Error("VS CPU match is missing the human seat");
  }
  return match.humanSeat;
}

function controlSeat(): PlayerId | null {
  return snapshot.lan?.seat ?? cpuHumanSeat();
}

function coarsePointer(): boolean {
  if (typeof window.matchMedia !== "function") {
    throw new Error("matchMedia is required");
  }
  return window.matchMedia("(pointer: coarse)").matches;
}

function prefersReducedMotion(): boolean {
  if (typeof window.matchMedia !== "function") {
    throw new Error("matchMedia is required");
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function canAct(): boolean {
  if (snapshot.match?.mode === "cpu" && playPresenter.busy) {
    return false;
  }
  if (isTutorial() && tutorialOpponentRunning) {
    return false;
  }
  return canControlSeat({
    view: snapshot.view,
    simulation: isSimulation(),
    tutorial: isTutorial(),
    tutorialBoardOpen: tutorialBoardOpen() || tutorialAllowsHudCommands(),
    lanSeat: snapshot.lan?.seat ?? null,
    humanSeat: cpuHumanSeat(),
    current: snapshot.match?.state.current ?? null,
  });
}

function canPickBoard(): boolean {
  if (snapshot.match?.mode === "cpu" && playPresenter.busy) {
    return false;
  }
  if (isTutorial() && tutorialOpponentRunning) {
    return false;
  }
  return canControlSeat({
    view: snapshot.view,
    simulation: isSimulation(),
    tutorial: isTutorial(),
    tutorialBoardOpen: tutorialBoardOpen(),
    lanSeat: snapshot.lan?.seat ?? null,
    humanSeat: cpuHumanSeat(),
    current: snapshot.match?.state.current ?? null,
  });
}

function resetCpuPresentation(): void {
  playPresenter.clear();
  presentationBusySince = 0;
  cameraFollow.yieldToUser();
  followFrom = null;
  followFace = null;
  followStartedAt = 0;
  followDuration = 0;
}

function beginCameraFollow(face: number | null, duration: number, reduced: boolean): void {
  followFace = face;
  followFrom = camera.position.clone();
  followStartedAt = performance.now();
  followDuration = duration;
  cameraFollow.start(face);
  if (reduced && face !== null) {
    const desired = followCameraPosition(face, camera.position.length());
    camera.position.set(desired.x, desired.y, desired.z);
    cameraFollow.yieldToUser();
  }
}

function syncCpuPresentation(): void {
  if (isTutorial()) {
    return;
  }
  const match = snapshot.match;
  if (!match || match.mode !== "cpu" || snapshot.view !== "play") {
    resetCpuPresentation();
    presentedMatchId = match?.id ?? null;
    presentedHistory = match?.history.length ?? 0;
    presentedState = match?.state ?? null;
    return;
  }
  if (presentedMatchId !== match.id) {
    resetCpuPresentation();
    presentedMatchId = match.id;
    presentedHistory = match.history.length;
    presentedState = match.state;
    const reduced = prefersReducedMotion();
    beginCameraFollow(
      playerViewFace(match.state, match.state.current),
      reduced ? 0 : PLAY_BEAT_MS,
      reduced,
    );
    return;
  }
  if (presentedState && match.history.length === presentedHistory + 1) {
    const command = match.history[match.history.length - 1];
    if (!command) {
      throw new Error("VS CPU history is missing the latest command");
    }
    const reduced = prefersReducedMotion();
    const now = performance.now();
    playPresenter.start(presentedState, match.state, command, now, reduced);
    if (playPresenter.busy) {
      presentationBusySince = now;
    }
    beginCameraFollow(
      playPresenter.followTarget,
      presentationDuration(command, reduced),
      reduced,
    );
  } else if (match.history.length !== presentedHistory) {
    resetCpuPresentation();
  }
  presentedHistory = match.history.length;
  presentedState = match.state;
}

function presentationCells(sample: ReturnType<PlayPresenter["sample"]>): Map<string, CellId> {
  const cellsByPiece = new Map<string, CellId>();
  const game = currentGame();
  if (!game) {
    throw new Error("VS CPU presentation is missing the current game");
  }
  for (const piece of game.pieces) {
    cellsByPiece.set(piece.id, piece.cell);
  }
  for (const captured of sample.heldCaptures) {
    cellsByPiece.set(captured.id, captured.cell);
  }
  return cellsByPiece;
}

function applyCpuPresentation(now: number): void {
  if (snapshot.match?.mode !== "cpu" || snapshot.view !== "play") {
    return;
  }
  const game = currentGame();
  if (
    game &&
    playPresenter.busy &&
    presentationBusySince > 0 &&
    now - presentationBusySince > PRESENTATION_WATCHDOG_MS
  ) {
    playPresenter.clear();
    presentationBusySince = 0;
  }
  if (game && playPresenter.busy) {
    const sample = playPresenter.sample(now);
    syncPieces(pieces, game, sample.heldCaptures);
    applyPresentationPoses(pieces, sample.poses, presentationCells(sample));
    if (sample.done) {
      syncPieces(pieces, game);
      presentationBusySince = 0;
    }
  }
  if (!cameraFollow.active || followFace === null || !followFrom) {
    return;
  }
  const radius = camera.position.length();
  const from = followFrom.clone().setLength(radius);
  const desired = followCameraPosition(followFace, radius);
  const progress = followDuration === 0 ? 1 : (now - followStartedAt) / followDuration;
  const eased = easeCameraPosition(
    { x: from.x, y: from.y, z: from.z },
    desired,
    progress,
  );
  camera.position.set(eased.x, eased.y, eased.z);
  if (progress >= 1) {
    cameraFollow.yieldToUser();
  }
}

function displayNotice(notice: string | null): string {
  if (!notice) {
    return "";
  }
  if (notice === COPY.lobby.peerLeft) {
    return t("copy.lobby.peerLeft");
  }
  if (notice === COPY.lobby.lanNeedsRelay) {
    return t("copy.lobby.lanNeedsRelay");
  }
  if (notice === COPY.lobby.lanRelayClosed) {
    return t("copy.lobby.lanRelayClosed");
  }
  if (notice === COPY.lobby.sessionFailed) {
    return t("copy.lobby.sessionFailed");
  }
  if (notice === COPY.lobby.saveInvalid) {
    return t("copy.lobby.saveInvalid");
  }
  if (notice === COPY.lobby.lanNeedInvite) {
    return t("copy.lobby.lanNeedInvite");
  }
  if (notice === COPY.lobby.lanNeedAnswer) {
    return t("copy.lobby.lanNeedAnswer");
  }
  if (notice === COPY.lobby.lanInviteInvalid) {
    return t("copy.lobby.lanInviteInvalid");
  }
  if (notice === COPY.lobby.lanHandshakeFailed) {
    return t("copy.lobby.lanHandshakeFailed");
  }
  return notice;
}

function currentGame(): GameState | null {
  return snapshot.match?.state ?? null;
}

function currentLegalTargets(): CellId[] {
  const game = currentGame();
  if (!game || game.phase !== "chess" || !canPickBoard()) {
    return tutorialForcedHighlights();
  }
  if (!selected) {
    return tutorialForcedHighlights();
  }
  const piece = pieceAt(game, selected);
  if (!piece || piece.owner !== game.current) {
    return tutorialForcedHighlights();
  }
  const forced = tutorialForcedHighlights();
  const step = tutorialController?.currentStep();
  if (step?.kind === "move" && sameCell(selected, step.from)) {
    return [step.to];
  }
  const legal = legalMovesFor(game, piece);
  if (forced.length > 0) {
    return forced.filter((target) => legal.some((cell) => cellKey(cell) === cellKey(target)));
  }
  return legal;
}

function tutorialForcedHighlights(): CellId[] {
  if (!isTutorial() || !tutorialController || !tutorialController.allowsBoardInput()) {
    return [];
  }
  return tutorialController.highlightCells(tutorialController.currentStep());
}

function resetTutorial(): void {
  tutorialController = null;
  tutorialOpponentRunning = false;
  setTutorialCoachVisible(tutorialCoachNodes.root, false);
  app.classList.remove("is-tutorial");
}

function maybeOfferTutorial(): void {
  try {
    if (localStorage.getItem(TUTORIAL_OFFERED_STORAGE_KEY)) {
      return;
    }
    localStorage.setItem(TUTORIAL_OFFERED_STORAGE_KEY, "1");
    showOmen(t("tutorial.offered"), 6400);
  } catch {
    // storage blocked
  }
}

async function runTutorialOpponentBeat(): Promise<void> {
  const game = currentGame();
  if (!tutorialController || !session || !game || tutorialOpponentRunning) {
    return;
  }
  tutorialOpponentRunning = true;
  tutorialController.beginOpponentIfNeeded(game);
  try {
    for (;;) {
      const command = tutorialController.popOpponentCommand();
      if (!command) {
        break;
      }
      await session.dispatch(command);
      paint();
      await new Promise((resolve) => window.setTimeout(resolve, 420));
    }
  } finally {
    tutorialOpponentRunning = false;
    paint();
  }
}

function ensureTutorialBoardSelection(): void {
  if (!isTutorial() || !tutorialController) {
    return;
  }
  const game = currentGame();
  const step = tutorialController.currentStep();
  if (!game || step.kind !== "move") {
    return;
  }
  const mover = pieceAt(game, step.from);
  if (!mover || mover.owner !== game.current) {
    return;
  }
  if (!selected || !sameCell(selected, step.from)) {
    selected = step.from;
  }
}

function tutorialCommandLabel(command: Command): string {
  if (command.type === "BuyCell") {
    return t("copy.actions.buy");
  }
  if (command.type === "SkipBuy") {
    return t("copy.actions.skipBuy");
  }
  if (command.type === "SkipTwist") {
    return t("copy.actions.skipTwist");
  }
  if (command.type === "SkipChess") {
    return t("copy.actions.skipChess");
  }
  if (command.type === "TwistVertex") {
    return `${t("copy.actions.twist")} ${command.vertex}${command.direction === 1 ? "+" : "-"}`;
  }
  throw new Error(`unsupported tutorial command: ${command.type}`);
}

function renderTutorialCoachCommands(game: GameState): void {
  tutorialCoachCommands.replaceChildren();
  if (!isTutorial() || !tutorialController || !canAct()) {
    tutorialCoachCommands.hidden = true;
    return;
  }
  const step = tutorialController.currentStep();
  const commands = legalCommands(game).filter((command) => {
    if (command.type === "MovePiece") {
      return false;
    }
    if (step.kind === "buyOrSkip") {
      return isTutorialBuyCommand(command);
    }
    if (step.kind === "twistOrSkip") {
      return isTutorialTwistCommand(command);
    }
    return false;
  });
  if (commands.length === 0) {
    tutorialCoachCommands.hidden = true;
    return;
  }
  tutorialCoachCommands.hidden = false;
  for (const command of commands) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = tutorialCommandLabel(command);
    button.addEventListener("click", () => {
      void dispatch(command);
    });
    tutorialCoachCommands.append(button);
  }
}

function syncTutorialCoach(): void {
  if (!isTutorial() || !tutorialController) {
    resetTutorial();
    tutorialCoachCommands.hidden = true;
    return;
  }
  const game = currentGame();
  if (game) {
    tutorialController.reconcilePhase(game);
  }
  if (tutorialAllowsHudCommands()) {
    hudOpen = true;
  }
  setTutorialCoachVisible(tutorialCoachNodes.root, true);
  app.classList.add("is-tutorial");
  paintTutorialCoach(tutorialCoachNodes, tutorialController, (key, values) => t(key, values));
  if (game) {
    renderTutorialCoachCommands(game);
  }
  if (tutorialController.needsEpilogueState()) {
    const vignette = tutorialController.epilogueSnapshot();
    session?.applyTutorialEpilogue(vignette.state, vignette.history);
    tutorialController.markEpilogueShown();
    lastEndedMatchId = null;
  }
  const step = tutorialController.currentStep();
  if (
    step.kind === "runOpponent" &&
    !tutorialOpponentRunning &&
    !tutorialController.opponentCommandsPending()
  ) {
    void runTutorialOpponentBeat();
  }
}

function seatName(game: GameState): string {
  return displaySeatName(snapshot.match?.seats[game.current] ?? COPY.players[game.current]);
}

function translatedOrder(house: "clyma" | "krona" | "exyna" | "cynta"): string {
  return t(`order.${house}`);
}

function paintStaticCopy(previousLocale: AppLocale = currentLocale()): void {
  document.title = t("copy.title");
  metaDescription.content = t("meta.description");
  kofiLink.href = KOFI_SUPPORT_URL;
  kofiLabel.textContent = t("meta.kofiLabel");
  kofiLink.setAttribute("aria-label", t("meta.kofi"));
  kofiLink.title = t("meta.kofiTitle");
  githubLink.setAttribute("aria-label", t("meta.github"));
  githubLink.title = t("meta.githubTitle");
  languageSwitcher.setAttribute("aria-label", t("language.label"));
  paintGitworkCopyright(gitworkCopyright, t("footer.copyright"), t("footer.copyrightTitle"));
  syncPlayCountLabel();
  paintProductHuntBadge(productHuntNodes, {
    alt: t("footer.productHuntAlt"),
    fallback: t("footer.productHuntFallback"),
  });
  privacyLink.textContent = t("footer.privacy");
  privacyLink.setAttribute("aria-label", t("footer.privacy"));
  privacyLink.title = t("footer.privacy");
  paintPrivacy(privacyNodes, privacyCopyFrom((key) => t(key)));
  paintHowItWorks(howNodes, howItWorksCopyFrom((key) => t(key)));
  transcriptOpen.textContent = t("copy.transcript.open");
  if (transcriptSource && isTranscriptOpen(transcriptRoot)) {
    openTranscriptForMatch(transcriptSource);
  } else {
    paintTranscriptOverlay(
      transcriptNodes,
      transcriptOverlayCopyFrom((key) => t(key)),
      transcriptPayload?.text ?? "",
    );
  }
  lobbyEyebrow.textContent = t("lobby.eyebrow");
  lobbyBlurb.textContent = t("lobby.blurb");
  lobbySaved.textContent = t("lobby.saved");
  startTutorial.textContent = t("copy.lobby.learnToPlay");
  startSim.textContent = t("copy.lobby.simulate");
  startCpu.textContent = t("copy.lobby.vsCpu");
  cpuDifficultyTitle.textContent = t("copy.lobby.cpuDifficultyTitle");
  cpuDiffButtons.easy.textContent = t("copy.lobby.cpuEasy");
  cpuDiffButtons.medium.textContent = t("copy.lobby.cpuMedium");
  cpuDiffButtons.hard.textContent = t("copy.lobby.cpuHard");
  cpuDiffButtons.hardPlus.textContent = t("copy.lobby.cpuHardPlus");
  syncCpuDifficultyButtons();
  cpuTitle.textContent = t("copy.lobby.cpuTitle");
  cpuWhite.textContent = t("copy.lobby.cpuWhite");
  cpuBlack.textContent = t("copy.lobby.cpuBlack");
  cpuCancel.textContent = t("copy.lobby.oracleCancel");
  hostLan.textContent = t("copy.lobby.hostLan");
  joinLan.textContent = t("copy.lobby.joinLan");
  lanNameLabel.textContent = t("copy.lobby.yourName");
  lanSetupCancel.textContent = t("copy.lobby.lanSetupBack");
  lanSetupConfirm.textContent =
    lanSetupIntent === "join" ? t("copy.lobby.lanJoinConfirm") : t("copy.lobby.lanOpen");
  roomCodeLabel.textContent = t("copy.lobby.roomCode");
  lanPasteInviteLabel.textContent = t("copy.lobby.lanPasteInvite");
  lanGuestAnswerHint.textContent = t("copy.lobby.lanGuestAnswerHint");
  lanGuestAnswerLabel.textContent = t("copy.lobby.lanGuestAnswer");
  lanCopyAnswer.textContent = t("copy.lobby.lanCopyAnswer");
  lanGuestCancel.textContent = t("copy.lobby.lanCancel");
  lanHostTab.textContent = t("copy.lobby.lanHostTab");
  lanInviteHint.textContent = t("copy.lobby.lanInviteHint");
  lanInviteFieldLabel.textContent = t("copy.lobby.lanInvite");
  lanCopyInvite.textContent = t("copy.lobby.lanCopyInvite");
  lanCopyInviteLink.textContent = t("copy.lobby.lanCopyInviteLink");
  lanAnswerHint.textContent = t("copy.lobby.lanAnswerHint");
  lanAnswerLabel.textContent = t("copy.lobby.lanAnswer");
  lanAcceptAnswer.textContent = t("copy.lobby.lanAcceptAnswer");
  lanWaitingCopy.textContent = t("copy.lobby.lanWaiting");
  lanCancel.textContent = t("copy.lobby.lanCancel");
  leaveSanctuaryLabel.textContent = t("copy.lobby.leaveSanctuary");
  leaveSanctuary.setAttribute("aria-label", t("copy.lobby.leaveSanctuary"));
  sanctuaryReturn.textContent = t("copy.lobby.enterSanctuary");
  volumeLabel.textContent = t("music.volume");
  peerChatPanel.paintCopy();
  refreshAmbienceCopy();
  favorWhiteLabel.textContent = t("copy.players.white");
  favorBlackLabel.textContent = t("copy.players.black");
  if (lanSetupIntent === "host" || lanSetupIntent === "join") {
    const previousDefault = defaultLanChampionName(lanSetupIntent, {
      white: catalogFor(previousLocale).copy.players.white,
      black: catalogFor(previousLocale).copy.players.black,
    });
    const englishDefault = defaultLanChampionName(lanSetupIntent, COPY.players);
    if (lanName.value === previousDefault || lanName.value === englishDefault) {
      lanName.value = defaultLanChampionName(lanSetupIntent, {
        white: t("copy.players.white"),
        black: t("copy.players.black"),
      });
    }
  }
}

function renderLanguageSwitcher(): void {
  languageSwitcher.replaceChildren();
  const locale = currentLocale();
  for (const code of LOCALES) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.locale = code;
    button.lang = htmlLang(code);
    button.setAttribute("aria-label", t(`language.${code}`));
    if (code === locale) {
      button.setAttribute("aria-current", "true");
    }
    const short = LANGUAGE_SHORT[code];
    if (!short) {
      throw new Error(`unknown locale: ${code}`);
    }
    button.textContent = short;
    button.addEventListener("click", () => {
      if (code === currentLocale()) {
        return;
      }
      const previous = currentLocale();
      chooseLocale(localStorage, code);
      paintStaticCopy(previous);
      renderLanguageSwitcher();
      renderOraclePicker();
      refreshAmbienceCopy();
      paint();
    });
    languageSwitcher.append(button);
  }
  syncFooterDock();
}

function renderSavedMatches(): void {
  savedMatches.replaceChildren();
  if (snapshot.saved.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = t("copy.lobby.empty");
    savedMatches.append(empty);
    return;
  }

  for (const match of snapshot.saved) {
    const row = document.createElement("div");
    row.className = "saved-match";
    const label = document.createElement("p");
    const stamp = new Date(match.updatedAt).toLocaleString(htmlLang(currentLocale()));
    const mode =
      match.mode === "simulation"
        ? t("saved.oracle")
        : match.mode === "cpu"
          ? t("saved.cpu")
          : t("saved.contest");
    const godLabel =
      match.mode === "simulation" && match.preferredFace !== undefined
        ? t("saved.seeking", { label: oracleSeekingLabel(match.preferredFace) })
        : "";
    const phaseLabel = t(`saved.phase.${match.state.phase}`);
    label.textContent = t("saved.line", {
      white: displaySeatName(match.seats.white),
      black: displaySeatName(match.seats.black),
      mode,
      god: godLabel,
      phase: phaseLabel,
      stamp,
    });
    const buttons = document.createElement("div");
    buttons.className = "saved-match-actions";
    const resume = document.createElement("button");
    resume.type = "button";
    resume.textContent = t("copy.lobby.resume");
    resume.addEventListener("click", () => {
      void session?.resume(match.id).catch((error: unknown) => {
        const raw = error instanceof Error ? error.message : COPY.lobby.saveInvalid;
        const text = displayNotice(raw) || raw;
        showOmen(text, 3200);
        void session?.refreshLobby();
      });
    });
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = t("copy.lobby.remove");
    remove.addEventListener("click", () => {
      void session?.deleteSaved(match.id);
    });
    buttons.append(resume);
    if (canExportMatchTranscript(match.mode)) {
      const transcript = document.createElement("button");
      transcript.type = "button";
      transcript.textContent = t("copy.transcript.open");
      transcript.addEventListener("click", () => {
        openTranscriptForMatch(match);
      });
      buttons.append(transcript);
    }
    buttons.append(remove);
    row.append(label, buttons);
    savedMatches.append(row);
  }
}

function syncFooterDock(): void {
  const height = siteFooter.getBoundingClientRect().height;
  if (!Number.isFinite(height) || height < 0) {
    throw new Error("footer height must be a non-negative finite number");
  }
  document.documentElement.style.setProperty("--footer-h", `${Math.round(height)}px`);
}

function syncHudDock(): void {
  const compact = isCompactViewport(window.innerWidth, window.innerHeight);
  const dock = compact && snapshot.view === "play" ? hud.getBoundingClientRect().height : 0;
  document.documentElement.style.setProperty("--hud-dock", `${Math.round(dock)}px`);
  syncFooterDock();
}

function renderTemples(game: GameState): void {
  temples.replaceChildren();
  const white = templeCounts(game.ownership, "white");
  const black = templeCounts(game.ownership, "black");
  for (const god of FACE_GODS) {
    const chip = document.createElement("div");
    chip.className = "temple";
    chip.style.borderColor = god.accent;
    const title = document.createElement("strong");
    title.textContent = god.god;
    const detail = document.createElement("span");
    detail.textContent = t("hud.temples", { white: white[god.face], black: black[god.face] });
    chip.append(title, detail);
    temples.append(chip);
  }
}

function renderFavor(game: GameState | null): void {
  const whiteScore = game?.scores.white ?? 0;
  const blackScore = game?.scores.black ?? 0;
  const share = favorShare(whiteScore, blackScore);
  favorWhite.style.width = `${share.white}%`;
  favorBlack.style.width = `${share.black}%`;
  favorWhiteN.textContent = whiteScore.toFixed(0);
  favorBlackN.textContent = blackScore.toFixed(0);
  const current = game?.current ?? null;
  favorWhiteRow.classList.toggle("is-current", current === "white");
  favorBlackRow.classList.toggle("is-current", current === "black");
  const lanSeat = controlSeat();
  favorWhiteRow.classList.toggle("is-waiting", lanSeat !== null && current === "white" && lanSeat !== "white");
  favorBlackRow.classList.toggle("is-waiting", lanSeat !== null && current === "black" && lanSeat !== "black");
}

function showOmen(text: string | null, holdMs = 4200): void {
  window.clearTimeout(omenTimer);
  if (!text || snapshot.view !== "play") {
    omen.hidden = true;
    omen.textContent = "";
    return;
  }
  omen.hidden = false;
  omen.textContent = text;
  omenTimer = window.setTimeout(() => {
    omen.hidden = true;
  }, holdMs);
}

function stopGodMove(): void {
  window.clearTimeout(godOmenTimer);
  signature.stop();
  lastEndedMatchId = null;
}

function maybePlayGodMove(): void {
  const match = snapshot.match;
  if (!match || snapshot.view !== "play") {
    stopGodMove();
    return;
  }
  if (match.state.phase !== "ended") {
    if (lastEndedMatchId === match.id) {
      stopGodMove();
    }
    return;
  }
  if (lastEndedMatchId === match.id) {
    return;
  }
  lastEndedMatchId = match.id;
  try {
    const result = godImpact(match.state, match.history);
    signature.play(result.winner.face, cells, performance.now());
    window.clearTimeout(godOmenTimer);
    godOmenTimer = window.setTimeout(() => {
      showOmen(godImpactBanner(result), 5200);
    }, 1800);
  } catch (error) {
    console.error(error);
    signature.stop();
  }
}

function opponentChatTitle(next: SessionSnapshot): string {
  const role = next.lan?.role;
  const match = next.match;
  if (!role || !match) {
    return t("chat.title");
  }
  const seat = role === "host" ? "black" : "white";
  const name = displaySeatName(match.seats[seat] ?? seat);
  return t("chat.titleWith", { name });
}

function opponentChatSpeaker(next: SessionSnapshot): string {
  const role = next.lan?.role;
  const match = next.match;
  if (!role || !match) {
    return "";
  }
  const seat = role === "host" ? "black" : "white";
  return displaySeatName(match.seats[seat] ?? seat);
}

function clearPeerChatRetryTimer(): void {
  window.clearTimeout(peerChatRetryTimer);
  peerChatRetryTimer = 0;
}

function schedulePeerChatRetry(next: SessionSnapshot): void {
  if (peerChatStopping || peerChatRetries >= PEER_CHAT_MAX_RETRIES) {
    return;
  }
  peerChatRetries += 1;
  clearPeerChatRetryTimer();
  peerChatRetryTimer = window.setTimeout(() => {
    syncPeerChat(next, true);
  }, 700 * peerChatRetries);
}

function stopPeerChat(): void {
  peerChatStopping = true;
  clearPeerChatRetryTimer();
  unsubscribePeerSignal?.();
  unsubscribePeerSignal = null;
  peerSignaling = null;
  peerChat?.close();
  peerChat = null;
  peerChatRetries = 0;
  peerChatPanel.resetSessionUi();
  peerChatPanel.setVisible(false);
  peerChatStopping = false;
}

function restartPeerChat(): void {
  if (peerChatStopping || snapshot.view !== "play" || snapshot.match?.mode !== "lan") {
    return;
  }
  clearPeerChatRetryTimer();
  peerChatRetries = 0;
  peerChat?.close();
  peerChat = null;
  unsubscribePeerSignal?.();
  unsubscribePeerSignal = null;
  peerSignaling = null;
  syncPeerChat(snapshot, true);
}

function beginPeerChatSession(next: SessionSnapshot): void {
  unsubscribePeerSignal?.();
  unsubscribePeerSignal = null;
  peerSignaling = null;
  const role = next.lan?.role;
  if (!role) {
    return;
  }
  const handlers = {
    onStatus: (status: "connecting" | "open" | "closed" | "unavailable") => {
      if (peerChatStopping) {
        return;
      }
      peerChatPanel.handleStatus(status);
      if (status === "open") {
        peerChatRetries = 0;
        clearPeerChatRetryTimer();
        return;
      }
      if (status !== "unavailable" && status !== "closed") {
        return;
      }
      peerChat?.close();
      peerChat = null;
      if (status === "unavailable" && !peerChatStopping) {
        schedulePeerChatRetry(next);
      }
    },
    onMessage: (frame: { text: string }) => {
      peerChatPanel.appendIncoming(frame.text, opponentChatSpeaker(next));
    },
  };
  if (pagesLan) {
    void PeerChatSession.startPages(() => pagesLan!.waitForChatChannel(), handlers).then((session) => {
      peerChat = session;
    });
    return;
  }
  if (!lanMatch) {
    return;
  }
  peerSignaling = new PeerSignalingBridge((message) => {
    if (message.type !== "peerSignal") {
      throw new Error("Peer signaling expected a peerSignal message");
    }
    lanMatch!.sendPeerSignal(message.payload);
  });
  peerChatLog(role, "session-start");
  peerChat = PeerChatSession.startLan({ role, signaling: peerSignaling, handlers });
  unsubscribePeerSignal = lanMatch.onPeerSignal((payload) => {
    peerSignaling?.deliver({ type: "peerSignal", payload });
  });
}

function syncPeerChat(next: SessionSnapshot, force = false): void {
  const lanPlay = next.view === "play" && next.match?.mode === "lan";
  peerChatPanel.setVisible(lanPlay);
  peerChatPanel.setSummaryTitle(opponentChatTitle(next));
  peerChatPanel.setMatchFrozen(isMatchEndedPlay(next.view, next.match?.state.phase));
  if (!lanPlay) {
    stopPeerChat();
    return;
  }
  if (peerChat && !force) {
    return;
  }
  if (!next.lan?.role) {
    return;
  }
  if (force) {
    peerChat?.close();
    peerChat = null;
  }
  beginPeerChatSession(next);
}

function renderHud(): void {
  const game = currentGame();
  const compact = isCompactViewport(window.innerWidth, window.innerHeight);
  hint.textContent = playHint(compact, isSimulation(), coarsePointer());
  const overlayOpen = lobbyOverlayOpen(snapshot.view, sanctuaryOpen);
  lobby.classList.toggle("hidden", !overlayOpen);
  const onLobbyScreen = snapshot.view === "lobby" || snapshot.view === "waiting";
  app.classList.toggle("is-lobby", onLobbyScreen);
  app.classList.toggle("is-sanctuary-open", onLobbyScreen && sanctuaryOpen);
  sanctuaryReturn.hidden = !sanctuaryReturnVisible(snapshot.view, sanctuaryOpen);
  app.classList.toggle("is-play", snapshot.view === "play");
  app.classList.toggle("is-match-ended", isMatchEndedPlay(snapshot.view, game?.phase));
  hud.classList.toggle("is-open", hudOpen || !compact);
  hudToggle.hidden = !compact;
  hudToggle.setAttribute("aria-expanded", hudOpen || !compact ? "true" : "false");
  hudToggle.textContent = hudOpen ? t("hud.hide") : t("hud.match");
  lobbyReturn.hidden = snapshot.view === "lobby" || snapshot.view === "waiting";
  const endedMatch = snapshot.match;
  transcriptOpen.hidden = !(
    isMatchEndedPlay(snapshot.view, game?.phase) &&
    endedMatch !== null &&
    canExportMatchTranscript(endedMatch.mode)
  );
  transcriptOpen.textContent = t("copy.transcript.open");
  const waitingLan = snapshot.view === "waiting";
  lanPanel.hidden = waitingLan;
  lanWaiting.hidden = !waitingLan;
  startTutorial.hidden = waitingLan;
  startSim.hidden = waitingLan;
  startCpu.hidden = waitingLan;
  syncLobbyChoiceButton(startSim, !oraclePicker.hidden);
  syncLobbyChoiceButton(startCpu, !cpuPicker.hidden);
  lanEntry.hidden = lanSetupIntent !== "idle";
  lanSetup.hidden = lanSetupIntent === "idle";
  lanSetupConfirm.textContent =
    lanSetupIntent === "join" ? t("copy.lobby.lanJoinConfirm") : t("copy.lobby.lanOpen");
  const joinSetup = lanSetupIntent === "join";
  roomCode.parentElement?.toggleAttribute("hidden", !joinSetup || browserPeerRelay);
  lanInviteLabel.hidden = !joinSetup || !browserPeerRelay;
  lanGuestHandshake.hidden = guestAnswer.length === 0;
  lanGuestAnswer.value = guestAnswer;
  if (waitingLan && snapshot.lan) {
    lanRoom.textContent = t("copy.lobby.lanRoom", { code: snapshot.lan.roomCode });
    const joinUrl = browserPeerRelay
      ? pagesJoinUrl(window.location.origin, import.meta.env.BASE_URL)
      : preferredLanJoinUrl(
          snapshot.lan.joinUrls,
          window.location.hostname,
          window.location.origin,
        );
    lanJoinHint.textContent = t("copy.lobby.lanJoinHint", { url: joinUrl });
    lanHostTab.hidden = !browserPeerRelay;
    lanHostHandshake.hidden = !browserPeerRelay;
    lanHostInvite.value = hostInvite;
  } else {
    lanHostTab.hidden = true;
    lanHostHandshake.hidden = true;
  }
  const notice = displayNotice(snapshot.notice ?? snapshot.lan?.notice ?? null);
  lanNote.hidden = notice.length === 0;
  lanNote.textContent = notice;
  lobbyReturn.textContent = t("copy.hud.lobby");
  const showSimToggle =
    isSimulation() &&
    snapshot.view === "play" &&
    (snapshot.match?.state.phase !== "ended" || oracleRecastTimer !== 0);
  simToggle.hidden = !showSimToggle;
  simToggle.textContent = runner?.isPaused ? t("copy.hud.resume") : t("copy.hud.pause");
  syncPeerChat(snapshot);
  renderSavedMatches();

  if (!game) {
    phase.textContent = t("copy.lobby.title");
    status.textContent = t("lobby.idle");
    score.textContent = t("hud.idleScore");
    rank.textContent = t("hud.idleRank");
    affect.textContent = t("hud.idleAffect");
    selection.textContent = formatCell(null);
    temples.replaceChildren();
    renderFavor(null);
    actions.replaceChildren();
    showOmen(null);
    lastGame = null;
    lastOmenKey = "";
    stopGodMove();
    return;
  }

  const player = game.players[game.current];
  phase.textContent =
    isSimulation() && snapshot.match?.preferredFace !== undefined
      ? oracleSeekingLabel(snapshot.match.preferredFace)
      : t(`copy.phase.${game.phase}`);
  status.textContent =
    game.phase === "ended"
      ? t("hud.laurels", {
          name:
            game.winner === "white" || game.winner === "black"
              ? displaySeatName(snapshot.match?.seats[game.winner] ?? game.winner)
              : t("hud.draw"),
        })
      : turnStatusLine({
          current: game.current,
          lanSeat: controlSeat(),
          copy: {
            toMove: t("copy.hud.toMove", { seat: seatName(game) }),
            yourTurn: t("copy.hud.yourTurn", { seat: seatName(game) }),
            waitingTurn: t("copy.hud.waitingTurn", { seat: seatName(game) }),
            turnMeta: t("copy.hud.turnMeta", { cash: player.cash, turn: game.turn }),
          },
        });
  score.textContent = t("hud.favor", {
    white: game.scores.white.toFixed(1),
    black: game.scores.black.toFixed(1),
  });
  const ranked = rankGame(game);
  const whiteRank = ranked.find((card) => card.id === "white");
  const blackRank = ranked.find((card) => card.id === "black");
  const leader = ranked[0];
  rank.textContent = t("hud.rank", {
    whiteOrder: translatedOrder(whiteRank?.bet.house ?? "clyma"),
    whiteGlyph: whiteRank?.bet.glyph ?? "",
    whiteName: whiteRank?.bet.name ?? "",
    blackOrder: translatedOrder(blackRank?.bet.house ?? "clyma"),
    blackGlyph: blackRank?.bet.glyph ?? "",
    blackName: blackRank?.bet.name ?? "",
    lead: t(`lead.${leader?.id ?? "none"}`),
  });
  affect.textContent = t("hud.affect", {
    love: player.affect.love.toFixed(1),
    hate: player.affect.hate.toFixed(1),
    loyalty: player.affect.loyalty.toFixed(1),
    jealousy: player.affect.jealousy.toFixed(1),
  });
  selection.textContent = formatCell(selected);
  renderTemples(game);
  renderFavor(game);
  const seats = snapshot.match?.seats ?? {
    white: t("copy.players.white"),
    black: t("copy.players.black"),
  };
  favorWhiteLabel.textContent = displaySeatName(seats.white);
  favorBlackLabel.textContent = displaySeatName(seats.black);
  const omenKey = `${game.ply}:${game.phase}:${game.players.white.captures}:${game.players.black.captures}:${game.turn}`;
  if (omenKey !== lastOmenKey) {
    showOmen(omenBetween(lastGame, game, seats));
    lastOmenKey = omenKey;
    lastGame = game;
  }

  actions.replaceChildren();
  if (!canAct()) {
    return;
  }
  for (const command of legalCommands(game)) {
    if (command.type === "MovePiece") {
      continue;
    }
    const button = document.createElement("button");
    button.type = "button";
    if (command.type === "BuyCell") {
      button.textContent = t("copy.actions.buy");
    } else if (command.type === "SkipBuy") {
      button.textContent = t("copy.actions.skipBuy");
    } else if (command.type === "SkipTwist") {
      button.textContent = t("copy.actions.skipTwist");
    } else if (command.type === "SkipChess") {
      button.textContent = t("copy.actions.skipChess");
    } else {
      button.textContent = `${t("copy.actions.twist")} ${command.vertex}${command.direction === 1 ? "+" : "-"}`;
    }
    button.addEventListener("click", () => {
      void dispatch(command);
    });
    actions.append(button);
  }
}

let playCountTotal: number | null = null;
const playCountInFlight = new Set<string>();

function syncPlayCountLabel(): void {
  paintPlayCount(
    playCount,
    playCountTotal,
    playCountTotal === null
      ? ""
      : t("copy.lobby.playsFinished", { count: String(playCountTotal) }),
  );
}

async function loadPlayCount(): Promise<void> {
  try {
    playCountTotal = await fetchPlayCountTotal();
  } catch (error) {
    console.error(error);
    playCountTotal = null;
  }
  syncPlayCountLabel();
  retryPendingPlays();
}

function submitPlayReport(report: PlayCountReport): void {
  if (playCountInFlight.has(report.contestId)) {
    return;
  }
  playCountInFlight.add(report.contestId);
  void reportFinishedPlay(report)
    .then((total) => {
      try {
        rememberReportedPlayId(localStorage, report.contestId);
        forgetPendingPlay(localStorage, report.contestId);
      } catch (error) {
        console.error(error);
      }
      playCountTotal = total;
      syncPlayCountLabel();
    })
    .catch((error) => {
      console.error(error);
      playCountInFlight.delete(report.contestId);
    });
}

function retryPendingPlays(): void {
  let pending: PlayCountReport[];
  try {
    const reported = readReportedPlayIds(localStorage);
    pending = readPendingPlays(localStorage).filter((entry) => !reported.has(entry.contestId));
  } catch (error) {
    console.error(error);
    return;
  }
  for (const report of pending) {
    submitPlayReport(report);
  }
}

function maybeReportFinishedPlay(): void {
  let report;
  try {
    report = finishedPlayReport(snapshot.match, snapshot.lan);
  } catch (error) {
    console.error(error);
    return;
  }
  if (!report) {
    if (snapshot.view === "lobby") {
      retryPendingPlays();
    }
    return;
  }
  try {
    if (readReportedPlayIds(localStorage).has(report.contestId)) {
      return;
    }
    rememberPendingPlay(localStorage, report);
  } catch (error) {
    console.error(error);
    return;
  }
  submitPlayReport(report);
}

function paint(): void {
  maybeReportFinishedPlay();
  syncCpuPresentation();
  ensureTutorialBoardSelection();
  const game = currentGame();
  if (game) {
    setBoardHighlights(cells, selected, currentLegalTargets());
    if (snapshot.match?.mode === "cpu" && playPresenter.busy) {
      const sample = playPresenter.sample(performance.now());
      syncPieces(pieces, game, sample.heldCaptures);
      applyPresentationPoses(pieces, sample.poses, presentationCells(sample));
      if (sample.done) {
        syncPieces(pieces, game);
      }
    } else {
      syncPieces(pieces, game);
    }
  }
  renderHud();
  syncTutorialCoach();
  maybePlayGodMove();
  syncHudDock();
}

async function dispatch(command: Command): Promise<void> {
  if (!session) {
    return;
  }
  if (isTutorial() && tutorialController) {
    const outcome = tutorialController.tryCommand(command);
    if (outcome === "reject") {
      showOmen(t("tutorial.reject"), 2800);
      return;
    }
    if (outcome === "ignore") {
      return;
    }
  }
  try {
    await session.dispatch(command);
    selected = null;
    syncTutorialCoach();
  } catch (error) {
    const message = error instanceof Error ? error.message : COPY.lobby.lanNeedsRelay;
    showOmen(displayNotice(message), 3200);
  }
}

function resize(): void {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  syncRendererSize();
  syncStageBackdrop();
  const compact = isCompactViewport(width, height);
  document.documentElement.classList.toggle("is-compact", compact);
  if (lastCompact !== compact) {
    lastCompact = compact;
    hudOpen = !compact;
    camera.position.setLength(cameraDistanceForViewport(width, height));
    paint();
    syncFooterDock();
    return;
  }
  syncHudDock();
}

function pickCell(event: PointerEvent): void {
  const game = currentGame();
  if (!game || !canPickBoard()) {
    return;
  }

  const bounds = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
  pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  const hits = raycaster.intersectObjects(
    [...pieces.children, ...cells.map((cell) => cell.mesh)],
    true,
  );
  const hit = hits[0];
  const cell = hit ? cellFromObject(hit.object) : null;

  if (!cell) {
    selected = null;
    paint();
    return;
  }

  if (isTutorial() && tutorialController) {
    const step = tutorialController.currentStep();
    if (step.kind === "move" && sameCell(cell, step.to)) {
      void dispatch({ type: "MovePiece", from: step.from, to: step.to });
      return;
    }
  }

  if (game.phase === "chess" && selected) {
    const legal = currentLegalTargets();
    if (legal.some((candidate) => cellKey(candidate) === cellKey(cell))) {
      void dispatch({ type: "MovePiece", from: selected, to: cell });
      return;
    }
  }

  if (isTutorial() && tutorialController) {
    const pick = tutorialController.trySelectCell(cell);
    if (pick === "reject") {
      showOmen(t("tutorial.rejectCell"), 2800);
      return;
    }
    if (pick === "accept") {
      selected = cell;
      syncTutorialCoach();
      paint();
      return;
    }
  }

  selected = cell;
  paint();
}

canvas.addEventListener("pointerdown", (event) => {
  pointerDown = { x: event.clientX, y: event.clientY };
});

canvas.addEventListener("pointerup", (event) => {
  if (!pointerDown) {
    return;
  }
  const dx = event.clientX - pointerDown.x;
  const dy = event.clientY - pointerDown.y;
  pointerDown = null;
  if (dx * dx + dy * dy > 16) {
    return;
  }
  pickCell(event);
});

hudToggle.addEventListener("click", () => {
  hudOpen = !hudOpen;
  paint();
});

window.addEventListener("resize", resize);
resize();

function tick(): void {
  const now = performance.now();
  signature.update(now);
  try {
    const presenting = playPresenter.busy;
    applyCpuPresentation(now);
    if (presenting && !playPresenter.busy) {
      paint();
    }
  } catch (error) {
    console.error(error);
  }
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

mountAmbience(infinity, infinityCanvas, volume, bgmPrev, bgmNext);
bindButtonPress(document);
paintStaticCopy();
renderLanguageSwitcher();
renderOraclePicker();
paint();
tick();

function clearOracleRecast(): void {
  window.clearTimeout(oracleRecastTimer);
  oracleRecastTimer = 0;
}

function resetOracleQuest(): void {
  clearOracleRecast();
  oracleRecasts = 0;
  oracleHandledMatchId = null;
}

function applySimulationPolicy(match: SessionSnapshot["match"]): void {
  if (!runner) {
    return;
  }
  if (match?.preferredFace === undefined) {
    runner.setPolicy(new GreedyScorePolicy());
    return;
  }
  runner.setPolicy(new GodFavorPolicy(match.preferredFace));
}

function scheduleOracleRecast(preferredFace: number): void {
  clearOracleRecast();
  oracleRecastTimer = window.setTimeout(() => {
    oracleRecastTimer = 0;
    if (snapshot.view !== "play" || snapshot.match?.mode !== "simulation") {
      paint();
      return;
    }
    oracleRecasts += 1;
    void session?.startSimulation(preferredFace);
  }, ORACLE_RECAST_WAIT_MS);
  paint();
}

function handleOracleEnding(match: NonNullable<SessionSnapshot["match"]>): void {
  if (match.preferredFace === undefined || oracleHandledMatchId === match.id) {
    return;
  }
  oracleHandledMatchId = match.id;
  try {
    const decision = oracleDecision(
      match.state,
      match.history,
      match.preferredFace,
      oracleRecasts,
    );
    if (decision === "won") {
      return;
    }
    if (decision === "failed") {
      const preferredFace = match.preferredFace;
      window.setTimeout(() => {
        if (preferredFace === undefined) {
          throw new Error("oracle fail omen requires a preferred face");
        }
        showOmen(oracleFailOmen(preferredFace), 5200);
      }, 2800);
      return;
    }
    window.setTimeout(() => {
      if (oracleHandledMatchId === match.id) {
        showOmen(t("copy.simulation.recast"), 4000);
      }
    }, 2800);
    scheduleOracleRecast(match.preferredFace);
  } catch (error) {
    console.error(error);
  }
}

function syncSimulation(): void {
  const match = snapshot.match;
  const automated = match?.mode === "simulation" || match?.mode === "cpu";
  if (!runner || !match || !automated || snapshot.view !== "play") {
    runner?.stop();
    simulationMatchId = null;
    clearOracleRecast();
    return;
  }
  if (match.mode === "cpu") {
    const level = cpuDifficultyOrDefault(match.cpuDifficulty);
    runner.setPolicy(cpuPolicyForDifficulty(level));
  } else {
    applySimulationPolicy(match);
  }
  if (match.state.phase === "ended") {
    runner.stop();
    if (match.mode === "simulation") {
      handleOracleEnding(match);
    }
    return;
  }
  if (simulationMatchId !== match.id) {
    simulationMatchId = match.id;
    runner.start();
  } else if (runner.isHalted()) {
    runner.start();
  }
}

function handleAutomationFault(detail: string): void {
  console.error(detail);
  showOmen(t("copy.hud.automationFault"), 5200);
}

function renderOraclePicker(): void {
  oracleTitle.textContent = t("copy.lobby.oracleTitle");
  oracleCancel.textContent = t("copy.lobby.oracleCancel");
  oracleGods.replaceChildren();
  for (const god of FACE_GODS) {
    const button = document.createElement("button");
    button.type = "button";
    const name = document.createElement("strong");
    name.className = "oracle-god-name";
    const dot = document.createElement("span");
    const dotClass = GOD_DOT_CLASS[god.face];
    if (!dotClass) {
      throw new Error(`unknown tetrahedron face: ${god.face}`);
    }
    dot.className = `god-dot ${dotClass}`;
    name.append(dot, document.createTextNode(god.god));
    const domain = document.createElement("span");
    domain.textContent = godDomain(god.face);
    button.append(name, domain);
    button.addEventListener("click", () => {
      oraclePicker.hidden = true;
      oracleRecasts = 0;
      oracleHandledMatchId = null;
      clearOracleRecast();
      paint();
      void session?.startSimulation(god.face);
    });
    oracleGods.append(button);
  }
}

function leaveSanctuaryPrecinct(): void {
  if (snapshot.view !== "lobby") {
    return;
  }
  sanctuaryOpen = false;
  oraclePicker.hidden = true;
  cpuPicker.hidden = true;
  paint();
}

function enterSanctuary(): void {
  sanctuaryOpen = true;
  paint();
}

leaveSanctuary.addEventListener("click", () => {
  leaveSanctuaryPrecinct();
});
sanctuaryReturn.addEventListener("click", () => {
  enterSanctuary();
});
function openHowItWorks(): void {
  setHowItWorksOpen(howRoot, true);
  howCard.focus();
}

function closeHowItWorks(): void {
  setHowItWorksOpen(howRoot, false);
}

howLink.addEventListener("click", () => {
  openHowItWorks();
});
howIcon.addEventListener("click", () => {
  openHowItWorks();
});
howClose.addEventListener("click", () => {
  closeHowItWorks();
});
howRoot.addEventListener("click", (event) => {
  if (event.target === howRoot) {
    closeHowItWorks();
  }
});

function openPrivacyPolicy(): void {
  setPrivacyOpen(privacyRoot, true);
  privacyCard.focus();
}

function closePrivacyPolicy(): void {
  setPrivacyOpen(privacyRoot, false);
}

privacyLink.addEventListener("click", () => {
  openPrivacyPolicy();
});
privacyClose.addEventListener("click", () => {
  closePrivacyPolicy();
});
privacyRoot.addEventListener("click", (event) => {
  if (event.target === privacyRoot) {
    closePrivacyPolicy();
  }
});

function matchForTranscript(match: LocalMatch): LocalMatch {
  return {
    ...match,
    seats: {
      white: displaySeatName(match.seats.white),
      black: displaySeatName(match.seats.black),
    },
  };
}

function openTranscriptForMatch(match: LocalMatch): void {
  try {
    const exported = exportMatchTranscript(matchForTranscript(match), APP_VERSION, (key, values) =>
      t(key, values),
    );
    transcriptSource = match;
    transcriptPayload = {
      text: exported.text,
      json: transcriptJsonString(exported.json),
    };
    paintTranscriptOverlay(
      transcriptNodes,
      transcriptOverlayCopyFrom((key) => t(key)),
      exported.text,
    );
    setTranscriptOpen(transcriptRoot, true);
    transcriptCard.focus();
  } catch (error) {
    const raw = error instanceof Error ? error.message : COPY.transcript.unavailable;
    const text =
      raw === "transcript export is not available for this contest"
        ? t("copy.transcript.unavailable")
        : raw;
    showOmen(text, 3200);
  }
}

function closeTranscript(): void {
  setTranscriptOpen(transcriptRoot, false);
  transcriptSource = null;
}

async function copyTranscriptValue(value: string): Promise<void> {
  try {
    await copyText(value);
    showOmen(t("copy.transcript.copied"), 2400);
  } catch {
    showOmen(t("copy.transcript.copyFailed"), 3200);
  }
}

transcriptOpen.addEventListener("click", () => {
  const match = snapshot.match;
  if (!match) {
    showOmen(t("copy.transcript.unavailable"), 3200);
    return;
  }
  openTranscriptForMatch(match);
});
transcriptClose.addEventListener("click", () => {
  closeTranscript();
});
transcriptRoot.addEventListener("click", (event) => {
  if (event.target === transcriptRoot) {
    closeTranscript();
  }
});
transcriptCopyText.addEventListener("click", () => {
  if (!transcriptPayload) {
    showOmen(t("copy.transcript.unavailable"), 3200);
    return;
  }
  void copyTranscriptValue(transcriptPayload.text);
});
transcriptCopyJson.addEventListener("click", () => {
  if (!transcriptPayload) {
    showOmen(t("copy.transcript.unavailable"), 3200);
    return;
  }
  void copyTranscriptValue(transcriptPayload.json);
});
transcriptDownload.addEventListener("click", () => {
  if (!transcriptPayload) {
    showOmen(t("copy.transcript.unavailable"), 3200);
    return;
  }
  try {
    downloadTranscriptJson("tensorchess-transcript.json", transcriptPayload.json);
  } catch {
    showOmen(t("copy.transcript.downloadFailed"), 3200);
  }
});

window.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") {
    return;
  }
  if (isTranscriptOpen(transcriptRoot)) {
    closeTranscript();
    return;
  }
  if (isPrivacyOpen(privacyRoot)) {
    closePrivacyPolicy();
    return;
  }
  if (isHowItWorksOpen(howRoot)) {
    closeHowItWorks();
    return;
  }
  if (snapshot.view !== "lobby" || !sanctuaryOpen) {
    return;
  }
  if (!oraclePicker.hidden) {
    oraclePicker.hidden = true;
    paint();
    return;
  }
  if (!cpuPicker.hidden) {
    cpuPicker.hidden = true;
    paint();
    return;
  }
  leaveSanctuaryPrecinct();
});
async function prepareLan(): Promise<string[]> {
  if (browserPeerRelay) {
    return [pagesJoinUrl(window.location.origin, import.meta.env.BASE_URL)];
  }
  const info = await readLanInfo();
  const lanUrls = info.urls.filter((url) => !url.includes("127.0.0.1"));
  return lanUrls.length > 0 ? lanUrls : info.urls;
}

function pagesInviteText(): string {
  const pasted = lanInvite.value.trim();
  if (pasted.length > 0) {
    return pasted;
  }
  return inviteFromLocationHash(window.location.hash) ?? "";
}

function handshakeError(error: unknown): Error {
  const message = error instanceof Error ? error.message : COPY.lobby.lanHandshakeFailed;
  if (
    message === "Invite is empty" ||
    message === "Invite is invalid" ||
    message === "Invite version is invalid" ||
    message === "Invite kind is invalid" ||
    message === "Invite type must match its kind" ||
    message === "Invite room code is invalid" ||
    message === "Invite is missing a session description" ||
    message === "Guest needs the host offer invite" ||
    message === "Host needs the guest answer invite" ||
    message === "Answer invite does not match this room"
  ) {
    return new Error(COPY.lobby.lanInviteInvalid);
  }
  if (
    message === "Browser contest could not connect" ||
    message === "LAN data channel failed" ||
    message === "LAN data channel closed"
  ) {
    return new Error(COPY.lobby.lanHandshakeFailed);
  }
  return error instanceof Error ? error : new Error(COPY.lobby.lanHandshakeFailed);
}

async function copyText(value: string): Promise<void> {
  if (value.trim().length === 0) {
    throw new Error(COPY.lobby.lanHandshakeFailed);
  }
  await navigator.clipboard.writeText(value);
}

let lanBusy = false;

async function runLanAction(action: () => Promise<void>): Promise<void> {
  if (lanBusy) {
    return;
  }
  lanBusy = true;
  hostLan.disabled = true;
  joinLan.disabled = true;
  lanSetupConfirm.disabled = true;
  try {
    await action();
  } catch (error) {
    const message = error instanceof Error ? error.message : COPY.lobby.lanHandshakeFailed;
    lanNote.hidden = false;
    lanNote.textContent = displayNotice(message);
  } finally {
    lanBusy = false;
    hostLan.disabled = false;
    joinLan.disabled = false;
    lanSetupConfirm.disabled = false;
  }
}

async function requireSession(): Promise<ContestSession> {
  await sessionBoot;
  if (!session) {
    throw new Error(sessionBootError ?? COPY.lobby.sessionFailed);
  }
  return session;
}

function closeLanSetup(): void {
  lanSetupIntent = "idle";
  paint();
}

function openLanSetup(intent: Exclude<LanSetupIntent, "idle">): void {
  oraclePicker.hidden = true;
  resetOracleQuest();
  lanSetupIntent = intent;
  lanName.value = defaultLanChampionName(intent, {
    white: t("copy.players.white"),
    black: t("copy.players.black"),
  });
  lanNote.hidden = true;
  paint();
}

hostLan.addEventListener("click", () => {
  openLanSetup("host");
});
joinLan.addEventListener("click", () => {
  openLanSetup("join");
});
lanSetupCancel.addEventListener("click", () => {
  closeLanSetup();
});
lanSetupConfirm.addEventListener("click", () => {
  if (lanSetupIntent !== "host" && lanSetupIntent !== "join") {
    throw new Error("LAN setup confirm requires a host or join intent");
  }
  const intent = lanSetupIntent;
  const champion = resolveLanChampionName(lanName.value, intent, {
    white: t("copy.players.white"),
    black: t("copy.players.black"),
  });
  void runLanAction(async () => {
    const active = await requireSession();
    if (intent === "host") {
      const urls = await prepareLan();
      hostInvite = "";
      guestAnswer = "";
      lanAnswer.value = "";
      if (browserPeerRelay) {
        if (!pagesLan) {
          throw new Error(COPY.lobby.sessionFailed);
        }
        await pagesLan.prepareHost();
      }
      await active.hostLan(champion, urls);
      lanSetupIntent = "idle";
      if (browserPeerRelay) {
        if (!pagesLan) {
          throw new Error(COPY.lobby.sessionFailed);
        }
        const code = active.snapshot().lan?.roomCode;
        if (!code) {
          throw new Error(COPY.lobby.sessionFailed);
        }
        try {
          hostInvite = await pagesLan.beginHostOffer(code);
        } catch (error) {
          await active.leaveToLobby();
          throw handshakeError(error);
        }
        paint();
      }
      return;
    }
    await prepareLan();
    if (browserPeerRelay) {
      if (!pagesLan) {
        throw new Error(COPY.lobby.sessionFailed);
      }
      const invite = pagesInviteText();
      if (invite.length === 0) {
        throw new Error(COPY.lobby.lanNeedInvite);
      }
      try {
        const prepared = await pagesLan.prepareGuest(invite);
        guestAnswer = prepared.answer;
        lanSetupIntent = "idle";
        paint();
        await active.joinLan(prepared.code, champion);
      } catch (error) {
        throw handshakeError(error);
      }
      return;
    }
    await active.joinLan(roomCode.value, champion);
    lanSetupIntent = "idle";
  });
});
lanAcceptAnswer.addEventListener("click", () => {
  void runLanAction(async () => {
    if (!pagesLan) {
      throw new Error(COPY.lobby.sessionFailed);
    }
    const answer = lanAnswer.value.trim();
    if (answer.length === 0) {
      throw new Error(COPY.lobby.lanNeedAnswer);
    }
    try {
      await pagesLan.acceptHostAnswer(answer);
    } catch (error) {
      throw handshakeError(error);
    }
  });
});
lanCopyInvite.addEventListener("click", () => {
  void copyText(hostInvite).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : COPY.lobby.lanHandshakeFailed;
    lanNote.hidden = false;
    lanNote.textContent = displayNotice(message);
  });
});
lanCopyInviteLink.addEventListener("click", () => {
  const pageUrl = pagesJoinUrl(window.location.origin, import.meta.env.BASE_URL);
  void copyText(inviteLink(pageUrl, hostInvite)).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : COPY.lobby.lanHandshakeFailed;
    lanNote.hidden = false;
    lanNote.textContent = displayNotice(message);
  });
});
lanCopyAnswer.addEventListener("click", () => {
  void copyText(guestAnswer).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : COPY.lobby.lanHandshakeFailed;
    lanNote.hidden = false;
    lanNote.textContent = displayNotice(message);
  });
});
function cancelPagesHandshake(): void {
  hostInvite = "";
  guestAnswer = "";
  lanAnswer.value = "";
  lanSetupIntent = "idle";
  void session?.leaveToLobby();
}
lanCancel.addEventListener("click", () => {
  cancelPagesHandshake();
});
lanGuestCancel.addEventListener("click", () => {
  cancelPagesHandshake();
});
startSim.addEventListener("click", () => {
  lanSetupIntent = "idle";
  cpuPicker.hidden = true;
  oraclePicker.hidden = false;
  paint();
  const compact = isCompactViewport(window.innerWidth, window.innerHeight);
  window.requestAnimationFrame(() => {
    scrollOracleGodsIntoView(oracleGods, compact, prefersReducedMotion());
  });
});
oracleCancel.addEventListener("click", () => {
  oraclePicker.hidden = true;
  paint();
});
startCpu.addEventListener("click", () => {
  lanSetupIntent = "idle";
  oraclePicker.hidden = true;
  selectedCpuDifficulty = readStoredCpuDifficulty();
  syncCpuDifficultyButtons();
  cpuPicker.hidden = false;
  paint();
});
cpuCancel.addEventListener("click", () => {
  cpuPicker.hidden = true;
  paint();
});
for (const [level, button] of Object.entries(cpuDiffButtons) as [CpuDifficulty, HTMLButtonElement][]) {
  button.addEventListener("click", () => {
    selectCpuDifficulty(level);
  });
}
cpuWhite.addEventListener("click", () => {
  cpuPicker.hidden = true;
  paint();
  void session?.startCpu("white", selectedCpuDifficulty);
});
cpuBlack.addEventListener("click", () => {
  cpuPicker.hidden = true;
  paint();
  void session?.startCpu("black", selectedCpuDifficulty);
});
simToggle.addEventListener("click", () => {
  if (!runner) {
    return;
  }
  if (runner.isPaused) {
    runner.resume();
  } else {
    runner.pause();
    clearOracleRecast();
  }
  paint();
});
startTutorial.addEventListener("click", () => {
  lanSetupIntent = "idle";
  oraclePicker.hidden = true;
  cpuPicker.hidden = true;
  resetTutorial();
  tutorialController = TutorialController.fromOpening();
  void session?.startTutorial();
});
tutorialContinueEl.addEventListener("click", () => {
  if (!tutorialController) {
    return;
  }
  if (tutorialController.currentStep().kind === "finish") {
    resetTutorial();
    void session?.leaveToLobby();
    return;
  }
  tutorialController.continueNarrate();
  syncTutorialCoach();
  paint();
});
tutorialPlayCpuEl.addEventListener("click", () => {
  resetTutorial();
  selectedCpuDifficulty = "easy";
  syncCpuDifficultyButtons();
  void session?.startCpu("white", "easy");
});
tutorialExitEl.addEventListener("click", () => {
  resetTutorial();
  void session?.leaveToLobby();
});
lobbyReturn.addEventListener("click", () => {
  selected = null;
  runner?.stop();
  resetCpuPresentation();
  resetTutorial();
  simulationMatchId = null;
  resetOracleQuest();
  oraclePicker.hidden = true;
  cpuPicker.hidden = true;
  lanSetupIntent = "idle";
  sanctuaryOpen = true;
  stopGodMove();
  hostInvite = "";
  guestAnswer = "";
  lanAnswer.value = "";
  void session?.leaveToLobby();
});

async function bootMatch(): Promise<void> {
  const repo = await createMatchRepository();
  const local = new LocalMatchSession(repo);
  pagesLan = browserPeerRelay ? new PagesLanBridge() : null;
  const lanTransport = pagesLan ?? new BrowserLanTransport(lanSocketUrl(window.location));
  const lan = new LanMatchSession(lanTransport);
  lanMatch = lan;
  session = new ContestSession(local, lan);
  runner = new SimulationRunner(local, new GreedyScorePolicy(), ORACLE_STEP_MS, {
    isPresentationIdle: () => !playPresenter.busy,
    cpuThinkMs: CPU_THINK_MS,
    cpuBeatMs: PLAY_BEAT_MS,
    pollMs: CPU_POLL_MS,
    onAutomationFault: handleAutomationFault,
  });
  session.subscribe((next) => {
    snapshot = next;
    paint();
    syncSimulation();
  });
  await session.refreshLobby();
  void loadPlayCount();
  maybeOfferTutorial();
  const hashedInvite = inviteFromLocationHash(window.location.hash);
  if (hashedInvite) {
    lanInvite.value = hashedInvite;
  }
}

peerChatPanel.ui.form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = peerChatPanel.ui.input.value.trim();
  if (!text || !peerChat) {
    return;
  }
  if (!peerChat.isReady() || !peerChatPanel.isSendReady()) {
    showOmen(t("chat.notReady"), 2800);
    return;
  }
  try {
    peerChat.send(text);
    peerChatPanel.appendOutgoing(text);
    peerChatPanel.ui.input.value = "";
  } catch (error) {
    const role = snapshot.lan?.role ?? "pages";
    const debugRole = role === "host" || role === "guest" ? role : "pages";
    const detail = {
      message: error instanceof Error ? error.message : "unknown",
      ready: peerChat.isReady(),
      uiReady: peerChatPanel.isSendReady(),
    };
    peerChatWarn(debugRole, "send-failed", detail);
    console.error("[tensorchess-peer-chat] send-failed", debugRole, detail, error);
    showOmen(t("chat.sendFailed"), 2800);
  }
});

hostLan.disabled = true;
joinLan.disabled = true;
sessionBoot = bootMatch()
  .catch(() => {
    sessionBootError = COPY.lobby.sessionFailed;
    lanNote.hidden = false;
    lanNote.textContent = displayNotice(COPY.lobby.sessionFailed);
  })
  .finally(() => {
    if (!lanBusy) {
      hostLan.disabled = false;
      joinLan.disabled = false;
    }
  });
