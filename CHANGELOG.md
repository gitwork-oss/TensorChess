# Changelog

Versions use `0.MINOR.name`. The name marks the release theme.

## 0.42.tally — 2026-12-31

Show a global finished-contest total in the lobby. Gitwork keeps the first-party count. Tutorial finishes do not increment it.

### Play tally

- The lobby footer shows how many contests have finished worldwide
- VS CPU, Consult the oracle, and LAN or Pages contests report once when they reach the ended phase
- Learn to play, unfinished contests, and lobby visits do not count
- LAN and Pages rooms report only from the host, using a minted contest id
- Resuming an already finished save does not report again
- If the Gitwork total cannot be loaded, the footer hides the number

### Privacy

- The privacy policy still says the host embeds no third-party analytics, and now discloses the first-party Gitwork counter
- The POST sends a contest id and mode. Gitwork sees the request IP. No TensorChess account is required

## 0.41.recall — 2026-12-30

Read and export a finished or saved contest as a local transcript, and grow the lobby playlist to 70 Creative Commons tracks.

### Transcript

- Ended VS CPU and oracle matches show **Transcript** beside **Return to lobby**
- Saved contests in the lobby add **Transcript** next to Resume and Delete, including mid-game saves
- The dialog shows a replay of each command with LIFE favor after the move, plus **Copy text**, **Copy JSON**, and **Download JSON**
- Export stays in the browser. Tutorial and LAN contests are out of this first pass

### Lobby music

- Thirty more Kevin MacLeod tracks from incompetech ship under CC BY 4.0, with MP3s, catalog metadata, and [`public/audio/CREDITS.md`](public/audio/CREDITS.md) entries
- Playlist tests lock the 70-track catalog order and metadata in [`src/playlist.ts`](src/playlist.ts)

### Docs

- [`playbooks/TESTING_PLAYBOOK.md`](playbooks/TESTING_PLAYBOOK.md) covers the ended-match and saved-contest transcript path
- [`playbooks/COPYRIGHT_PLAYBOOK.md`](playbooks/COPYRIGHT_PLAYBOOK.md) and [`playbooks/CONTENT_PLAYBOOK.md`](playbooks/CONTENT_PLAYBOOK.md) record the 70-track playlist

## 0.40.guide — 2026-12-27

Guided onboarding for new champions, clearer scoring copy, and a README note on playing without a copilot.

### Learn to play

- Lobby **Learn to play** runs a coached tutorial: first ivory move, temple tribute and Atlas buttons in the coach card, one scripted Hades turn, and an epilogue for LIFE favor versus god impact
- Tutorial mode does not write to saved contests; exit returns to the sanctuary

### How it works

- Dialog adds temple economy, how favor moves, the Olympus epilogue, and one line per patron god
- English tutorial and expanded `how.*` strings ship in all seven catalogs (`learnToPlay` is localized; tutorial steps use English until translated)

### Docs

- [`README.md`](README.md): **Why TensorChess** (deliberate thinking, four gods, two victories)
- [`playbooks/TESTING_PLAYBOOK.md`](playbooks/TESTING_PLAYBOOK.md) and [`playbooks/GAME_DESIGN_PLAYBOOK.md`](playbooks/GAME_DESIGN_PLAYBOOK.md) cover the tutorial path

## 0.39.herald — 2026-12-26

Open Graph and Twitter cards use a new 1200×630 preview built from the Olympus palette and tetrahedron board art.

### Visual assets

- Add editable source [`public/og.svg`](public/og.svg) and regenerate [`public/og.png`](public/og.png) via `npm run og:render`
- Document OG workflow in [`playbooks/CONTENT_PLAYBOOK.md`](playbooks/CONTENT_PLAYBOOK.md)

## 0.38.stereo — 2026-12-25

On mobile, the lobby music dock is a single row: infinity play on the left, volume and track steps on the right, with matching side margins.

### Mobile UX

- Lay out `.infinity-dock` full width with `10px` plus safe-area padding on both sides
- Match volume strip width to the infinity control and align tops with the play/pause control

## 0.37.field — 2026-12-25

Mobile play hides the site footer so the match HUD can use the full width above the home indicator.

### Mobile UX

- Hide copyright, privacy, and language controls during play on the compact breakpoint; lobby and waiting keep the footer
- Dock the HUD to the bottom of the viewport and allow a taller sheet; omens sit above the collapsed HUD dock
- Allow zero measured footer height when the footer is not displayed

## 0.36.dock — 2026-12-25

On phones and narrow portrait layouts, lobby music controls sit under the TensorChess title instead of the bottom-left corner.

### Mobile UX

- Move the infinity play button and volume/prev/next strip below the title on the existing mobile breakpoint
- Add `--chrome-h` so lobby overlays and sanctuary controls clear the taller header stack
- Relax bottom padding and side margins that previously reserved space for a bottom-left music dock

## 0.35.encore — 2026-12-25

The lobby playlist doubles to 40 Creative Commons tracks, and contributor issue docs ship for the public repo.

### Lobby music

- Twenty more Kevin MacLeod tracks near Cosmic Swimmer tempo (113 to 116 BPM), with MP3s, catalog metadata, and [`public/audio/CREDITS.md`](public/audio/CREDITS.md) entries
- Playlist tests lock the 40-track catalog order and metadata in [`src/playlist.ts`](src/playlist.ts)

### Docs

- [`ISSUE_PLAYBOOK.md`](playbooks/ISSUE_PLAYBOOK.md) for filing and triaging GitHub issues on gitwork-oss, including LAN chat debug notes and the security path
- [`CONTRIBUTING.md`](CONTRIBUTING.md), [`AGENTS.md`](AGENTS.md), [`playbooks/README.md`](playbooks/README.md), and [`MAINTAINER_PLAYBOOK.md`](playbooks/MAINTAINER_PLAYBOOK.md) link the issue playbook
- LAN chat operator notes in [`NETWORK_PLAYBOOK.md`](playbooks/NETWORK_PLAYBOOK.md)

## 0.34.link — 2026-12-25

LAN chat no longer relies on Olympian going first; guest hello retries and listener order match production wiring.

### Opponent chat

- Start WebRTC negotiation before subscribing to relay `peerSignal` (matches host adapter order)
- Guest retries `hello` every 1.5s until the offer lands; send stays disabled until status is `open`
- `chat.notReady` omen and copy that either champion can send once linked

## 0.33.channel — 2026-12-25

Hades could still not send LAN chat when a buffered guest `hello` made the host call `createOffer` before `createDataChannel`, so the SDP omitted the chat channel.

### Opponent chat

- Host creates the chat data channel before subscribing to signaling (including flushed hellos)
- Regression tests for buffered-hello negotiation and full `LanMatchSession` relay wiring

## 0.32.guest — 2026-12-25

Hades could not send LAN chat because WebRTC offers often arrived before the guest subscribed to `peerSignal`.

### Opponent chat

- Guest sends a `hello` before the host offers; the host waits for that cue instead of firing the offer on `ready`
- Buffer early `peerSignal` messages in `LanMatchSession` and `PeerSignalingBridge` so SDP and ICE are not dropped

## 0.31.whisper — 2026-12-25

In-match opponent chat is tuned for discoverability, resilience, and screen-reader friendly feedback without adding persistence.

### Opponent chat

- Panel opens on the first incoming message; unread badge while collapsed; opponent name in summary and message lines
- Retry with backoff when chat cannot connect; send failures surface as omens; chat input locks when the contest ends
- `PeerChatPanel` controller, LAN integration tests, and `peerChatLan` e2e regression

## 0.30.chat — 2026-12-25

Two-player LAN contests gain optional encrypted in-match chat between Olympian and Hades while the authoritative game path stays unchanged.

### LAN / Pages chat

- Collapsible **Opponent chat** strip in the play HUD during LAN contests only
- WebRTC data channel `tensorchess-chat` (DTLS); Pages reuses the game peer connection, Wi-Fi LAN uses a second peer link with opaque `peerSignal` on the existing relay
- `chat.*` strings in all seven catalogs; protocol and relay tests for `peerSignal`

## 0.29.marquee — 2026-12-25

The lobby music dock keeps a fixed width so long track credits do not stretch the panel sideways.

### Music dock

- Fixed dock width on desktop, compact, and short lobby layouts
- Track credit scrolls horizontally when the title is wider than the viewport; reduced motion falls back to ellipsis
- Volume label centered above the slider column between prev and next

## 0.28.transport — 2026-12-25

The lobby music dock adds minimal previous and next controls beside the volume slider so you can step through the playlist without leaving the board.

### Music

- Chevron prev and next on the volume row; previous disables until a track has played
- In-session back and forward stacks; fair shuffle advances only on skip forward with an empty redo queue or when a track ends
- `music.prev`, `music.next`, and title strings in all seven catalogs

## 0.27.footer — 2026-12-25

Lobby footer adds a Product Hunt badge and a privacy policy overlay, with quieter styling so play stays in focus.

### Footer

- Featured Product Hunt link for [tensorchess](https://www.producthunt.com/products/tensorchess) (post id in `src/productHunt.ts`)
- Privacy policy dialog in seven catalogs; aligned with [`playbooks/SECURITY_PRIVACY_PLAYBOOK.md`](playbooks/SECURITY_PRIVACY_PLAYBOOK.md)
- Badge only on the lobby board view after **Leave the sanctuary**; hidden inside the overlay and during contests, dimmed when visible, extra `--footer-gap` clearance

## 0.26.guard — 2026-12-25

VS CPU automation recovers from faults instead of freezing on Waiting for Hades. Saved contests are validated on resume. Vitest regression covers CPU difficulties and persistence. Operator docs live under `playbooks/`.

### Play

- `SimulationRunner` surfaces automation faults, restarts when halted, and falls back if policy search throws
- Hard and Hard+ minimax use node and millisecond budgets
- Presentation watchdog clears stuck CPU move animations
- `parseLocalMatch` rejects damaged IndexedDB saves; lobby refresh prunes them

### Tests and docs

- `npm run test:e2e` and [`playbooks/E2E_PLAYBOOK.md`](playbooks/E2E_PLAYBOOK.md)
- All playbooks moved to [`playbooks/`](playbooks/README.md); links updated across the repo
- `automationFault` and `saveInvalid` copy in seven catalogs

## 0.25.cpu — 2026-12-25

VS CPU now asks how strong the computer should be before you pick Olympian or Hades. Easy, Medium, Hard, and Hard+ map to different contest search depths. Hard and Hard+ cap minimax nodes so the browser stays responsive.

### Play

- Lobby difficulty row with selection saved on the match and in local storage
- Medium matches the previous one-reply contest policy
- Hard+ e2e coverage for Olympian turn handoff and bounded search time

## 0.24.support — 2026-12-25

The top bar Ko-fi control shows a visible Support label beside the cup icon in all seven languages. Screen readers and tooltips still say Support on Ko-fi.

### UI

- Added `#kofi-label` and `meta.kofiLabel` in every catalog
- Compact layouts keep the icon and Support text tappable at 44px height

## 0.23.dock — 2026-12-25

The music dock keeps track credit and volume only. The fair shuffle still commits a seed in local storage, but the SHA-256 hash no longer prints under the infinity control.

### Music

- Removed the `Fair shuffle {hash}` line from the lobby dock and the `music.fairness` labels in all seven catalogs
- Dock credit still follows the current artist and title

## 0.22.tempo — 2026-12-24

The lobby playlist grows to 20 Creative Commons tracks. Ten new tracks match Cosmic Swimmer at 114 BPM. Cosmic Swimmer stays out until written redistribution permission is filed.

### Music

- Eight more Kevin MacLeod tracks from incompetech ship at 114 BPM: Level Up, Night in Venice, Expeditionary, Devastation and Revenge, Street Party, New Friendly, Adventure Meme, and Umbrella Pants
- Sitario by Drake Stafford and Cyberia by JMHBM ship from Free Music Archive under CC BY 4.0
- The hash shuffle bag now plays each of the 20 tracks before any repeat
- Dock credit follows the current artist and title

### Docs

- [`COPYRIGHT_PLAYBOOK.md`](playbooks/COPYRIGHT_PLAYBOOK.md) and [`public/audio/CREDITS.md`](public/audio/CREDITS.md) record the new sources and credits

## 0.21.playlist — 2026-12-24

The lobby plays a 10-track Creative Commons playlist. Each finished track advances by a committed hash shuffle. Cosmic Swimmer stays out until written redistribution permission is filed.

### Music

- The unlicensed Tendts recording is removed from the repo and Pages
- Kevin MacLeod tracks from incompetech ship under CC BY 4.0, with dock credit and [`public/audio/CREDITS.md`](public/audio/CREDITS.md)
- Infinity motion follows the current track BPM
- Next song uses a SHA-256 seed commitment, HMAC rejection sampling, and a bag that plays each of the 10 tracks before any repeat
- Music labels in all seven catalogs are generic play/stop plus `{title} · {artist}`

### Docs

- [`COPYRIGHT_PLAYBOOK.md`](playbooks/COPYRIGHT_PLAYBOOK.md) records redistribution rules, Cosmic Swimmer, and CC BY credits

## 0.20.shade — 2026-12-24

VS CPU and Consult the oracle keep the darker shade while their pickers stay open.

### Lobby

- Clicking **VS CPU** leaves that button on the darker shade until the seat picker closes
- **Consult the oracle** uses the same selected shade while the god picker is open
- Cancel, Escape, and starting a contest restore the rest fill

## 0.19.watch — 2026-12-24

VS CPU is a watchable contest. Pieces slide, the camera follows the play, and after a turn the stage tilts so the next army is in view.

### Play

- A human or CPU move slides to its cell, and a capture stays until the mover arrives
- The camera follows the destination face, and a drag yields follow until the next play
- After a turn, the stage tilts to the face that holds most of the next player's pieces
- The computer waits for the slide, then thinks, then plays
- Reduced motion snaps the piece and the camera

### Docs

- VS CPU watch checks in [`TESTING_PLAYBOOK.md`](playbooks/TESTING_PLAYBOOK.md)

## 0.18.cpu — 2026-12-24

The lobby adds VS CPU beside Consult the oracle. The player picks Olympian or Hades, then faces a contest policy that scores LIFE first. Held buttons take a darker shade.

### Play

- **VS CPU** sits to the right of **Consult the oracle**
- The seat picker asks which army to lead, then starts a local contest against the computer
- The human acts only on the chosen seat; the computer plays the other seat
- CPU contests save and resume on this device
- How it works and all seven catalogs mention VS CPU

### Buttons

- A held button takes a darker shade
- Press state clears on release, slide-off, cancel, or window blur

### Docs

- README lists exact tetrahedron counts, placement and ownership ceilings, and notes that more faces or finer divisions drive those ceilings toward infinity
- Lobby checks in [`TESTING_PLAYBOOK.md`](playbooks/TESTING_PLAYBOOK.md) include VS CPU

## 0.17.footer — 2026-12-24

Language selection moves to a Gitwork-style footer, with a copyright link to Gitwork.dev.

### Footer

- Language buttons leave the top bar and sit in the footer, matching Gitwork
- The footer shows **© Gitwork.dev**, linking to [gitwork.dev](https://gitwork.dev)
- Compact screens keep How it works, Ko-fi, and GitHub in a single top-bar row
- Short landscape puts copyright and language on one footer row so the lobby and HUD stay tappable
- Footer copyright copy is in English, French, Spanish, Chinese, Russian, Polish, and Greek

### Docs

- Footer language and Gitwork.dev copyright checks in [`TESTING_PLAYBOOK.md`](playbooks/TESTING_PLAYBOOK.md)

## 0.16.guide — 2026-12-24

The top bar opens a How it works dialog that explains host color, two-tap moves, and the three turn phases.

### Guide

- Desktop **How it works** sits in the top bar next to Ko-fi and GitHub
- Compact screens use an info icon so language, How it works, and Ko-fi/GitHub stay on screen
- The dialog covers host takes white, two taps to move, chess then tribute then Atlas, LIFE favor, and oracle versus LAN
- Escape, Close, and the backdrop dismiss the dialog
- How it works copy is in English, French, Spanish, Chinese, Russian, Polish, and Greek

### Lobby and layout

- Desktop Consult is full width, with Host and Join side by side like the compact lobby
- Tablet portrait uses the compact HUD and pinch copy
- Compact language, How it works, Ko-fi, and GitHub stay tappable, including 44px targets
- Lobby music stays tappable above the sanctuary overlay
- Landscape lobby keeps Consult, Host, and Join visible
- Oracle cancel is **Cancel**, and reduced motion skips smooth god scroll and music-ball motion

### Docs

- How it works, compact header, and desktop lobby alignment checks in [`TESTING_PLAYBOOK.md`](playbooks/TESTING_PLAYBOOK.md)

## 0.15.lobby — 2026-12-24

The sanctuary puts Consult the oracle first and asks for a LAN name only when hosting or joining.

### Lobby

- Removed the unused Olympian and Underworld champion fields from the main sanctuary
- **Consult the oracle** sits above Host and Join on desktop and compact screens
- Host and Join collect **Your name** only after those buttons are tapped

### Docs

- Sanctuary order and LAN name-step checks in [`TESTING_PLAYBOOK.md`](playbooks/TESTING_PLAYBOOK.md)

## 0.14.seek — 2026-12-24

On compact screens, Consult the oracle scrolls the four gods into view.

### Lobby

- Compact lobby autoscrolls to Ares, Aphrodite, Athena, and Zeus after **Consult the oracle**
- Desktop lobby scroll stays unchanged

### Docs

- Compact oracle scroll check in [`TESTING_PLAYBOOK.md`](playbooks/TESTING_PLAYBOOK.md)

## 0.13.return — 2026-12-24

After a contest ends, Return to lobby stays visible on compact screens.

### HUD

- Compact collapsed HUD shows a primary **Return to lobby** button when the match is over
- Expanding the HUD keeps that button above match details
- Desktop ended contests use the same primary styling

### Docs

- Post-match compact HUD check in [`TESTING_PLAYBOOK.md`](playbooks/TESTING_PLAYBOOK.md)

## 0.12.coverage — 2026-12-24

Test coverage gates, 233 Vitest cases, and 100% core package coverage.

### Testing

- [`npm run test:coverage:core`](package.json) enforces 100% on `engine/`, `rank/`, `net/`, and `persist/`
- [`npm run test:coverage`](package.json) gates included host logic at ~95% lines (`happy-dom`, `fake-indexeddb`, `@vitest/coverage-v8`)
- [`vitest.core.config.ts`](vitest.core.config.ts), [`vitest.engine.config.ts`](vitest.engine.config.ts); security and match integration tests under `src/match/__tests__/`

### Small production seams

- Testable helpers in engine topology/chess paths; injectable LAN address readers in [`scripts/lanAddresses.ts`](scripts/lanAddresses.ts)
- [`net/src/protocol.ts`](net/src/protocol.ts) exports `historyCommandErrorMessage` for history parse errors

### Docs

- Coverage policy in [`TESTING_PLAYBOOK.md`](playbooks/TESTING_PLAYBOOK.md)

## 0.11.harden — 2026-12-24

LAN and WebRTC protocol hardening plus security integration tests.

### Net

- Strict [`net/src/gameState.ts`](net/src/gameState.ts) validation for broadcast state
- [`net/src/cells.ts`](net/src/cells.ts) shared cell parsing; [`net/src/protocol.ts`](net/src/protocol.ts) caps JSON at 65,536 characters
- Room codes use `crypto.getRandomValues` in [`net/src/relay.ts`](net/src/relay.ts)

### Host

- Pages invite blobs are size-limited; malformed `#lan=` hash encoding is ignored ([`src/match/invite.ts`](src/match/invite.ts))

### Tests

- [`net/src/__tests__/gameState.test.ts`](net/src/__tests__/gameState.test.ts), updated protocol tests, [`src/match/__tests__/lanSecurity.integration.test.ts`](src/match/__tests__/lanSecurity.integration.test.ts)

### Docs

- Threat model in [`NETWORK_PLAYBOOK.md`](playbooks/NETWORK_PLAYBOOK.md); limits in [`SECURITY_PRIVACY_PLAYBOOK.md`](playbooks/SECURITY_PRIVACY_PLAYBOOK.md) and [`TESTING_PLAYBOOK.md`](playbooks/TESTING_PLAYBOOK.md)

## 0.10.gratitude — 2026-12-24

Ko-fi support for voluntary tips.

### Support

- [`.github/FUNDING.yml`](.github/FUNDING.yml) enables the GitHub Sponsor menu via Ko-fi
- Top bar Ko-fi link beside GitHub; URL lives in [`src/support.ts`](src/support.ts) (slug must match `FUNDING.yml`)
- README support line; [`SECURITY_PRIVACY_PLAYBOOK.md`](playbooks/SECURITY_PRIVACY_PLAYBOOK.md) notes third-party tipping

### Maintainer

- Ko-fi page: `https://ko-fi.com/darula_hpp` (PayPal). Keep `KOFI_USERNAME` and `ko_fi` in sync

## 0.9.charter — 2026-12-23

MIT license, contributor playbooks, and security reporting.

### License

- [`LICENSE`](LICENSE) applies MIT to source and documentation
- [`CONTENT_PLAYBOOK.md`](playbooks/CONTENT_PLAYBOOK.md) separates bundled music and assets from code licensing

### Playbooks

- [`COPY_I18N_PLAYBOOK.md`](playbooks/COPY_I18N_PLAYBOOK.md): `COPY`, seven catalogs, and locale checks
- [`LOCAL_DEV_PLAYBOOK.md`](playbooks/LOCAL_DEV_PLAYBOOK.md): `dev`, `lan`, and Pages-style preview
- [`TESTING_PLAYBOOK.md`](playbooks/TESTING_PLAYBOOK.md): checks before a PR or release
- [`MAINTAINER_PLAYBOOK.md`](playbooks/MAINTAINER_PLAYBOOK.md): remotes, ship flow, and post-deploy checks
- [`SECURITY_PRIVACY_PLAYBOOK.md`](playbooks/SECURITY_PRIVACY_PLAYBOOK.md) and [`SECURITY.md`](SECURITY.md): WebRTC, LAN, and vulnerability reporting

### Docs

- [`README.md`](README.md), [`CONTRIBUTING.md`](CONTRIBUTING.md), and [`AGENTS.md`](AGENTS.md) link the new playbooks

## 0.8.invite — 2026-12-23

GitHub Pages contests through an in-browser invite handshake.

### Pages

- Host a contest on the live site. The host browser runs the room and must keep that tab open
- The waiting room prints the Pages URL, the room code, and an invite
- The guest pastes the invite, returns an answer, and the host accepts it
- After the handshake, the two browsers play over a WebRTC data channel
- Same-Wi-Fi rooms can still use `npm run lan`

### Docs

- [`CONTRIBUTING.md`](CONTRIBUTING.md) records project rules and how to open a pull request
- [`NETWORK_PLAYBOOK.md`](playbooks/NETWORK_PLAYBOOK.md) and [`SHIPPING_PLAYBOOK.md`](playbooks/SHIPPING_PLAYBOOK.md) cover the Pages invite path and the local Wi-Fi path

## 0.7.lan — 2026-12-23

LAN contests on two devices, with a Wi-Fi join URL and a shipping playbook.

### LAN

- Host a LAN contest on one machine with `npm run lan`, then join from another device with the four-character room code
- The host plays Olympian and the guest plays Hades. Each device may act only on its own turn
- The waiting room prints the Wi-Fi join URL, ranked ahead of virtual bridge addresses
- GitHub Pages stays a static host and tells champions that LAN play needs `npm run lan`
- Illegal commands stay in the contest and show as an omen

### Playbooks

- [`NETWORK_PLAYBOOK.md`](playbooks/NETWORK_PLAYBOOK.md) records LAN host, join, and phone-reachability checks
- [`SHIPPING_PLAYBOOK.md`](playbooks/SHIPPING_PLAYBOOK.md) records version, commit, Pages deploy, and live-build confirmation

## 0.6.sanctuary — 2026-12-23

Lobby overlay exit so the opening screen is no longer a closed modal.

### Lobby

- Leave the sanctuary dismisses the lobby overlay and reveals the tetrahedron
- Enter the sanctuary restores the lobby, and Escape also leaves the precinct
- Sanctuary copy is translated in all seven languages, including Greek temenos wording

## 0.5.oracle — 2026-12-23

Oracle god simulations, seven-language host copy, and a dim seal watermark on the stage.

### Oracle

- Consult the oracle opens a four-god picker for Ares, Aphrodite, Athena, and Zeus
- Favored simulations bias play toward the chosen face and recast until that god wins by face-local impact
- Recasts stop after eight attempts, and pause or lobby return cancels a pending recast

### Languages

- English, French, Spanish, Chinese, Russian, Polish, and Greek catalogs through `use-intl`
- Top-bar language switcher with the choice stored in `localStorage`

### Stage

- Dim centered gold-and-circuit seal watermark behind the tetrahedron

## 0.4.crisp — 2026-12-23

Sharper Retina board rendering and a cleaner saved-contest lobby.

### Board

- Native device pixel ratio, refreshed on resize
- Opaque WebGL canvas with reliable antialiasing
- Closer desktop camera so each cell covers more pixels
- Lower ACES exposure so cell and piece edges stay hard

### Play

- Saved contest Resume and Delete buttons share equal width with a gap between them
- Lobby card is slightly wider so match labels stay readable

## 0.3.seal — 2026-12-23

Gold tetrahedron seal for the tab icon and social preview.

### Ship

- Favicon ICO, Apple touch icon, and Open Graph image from the gold tetrahedron seal

## 0.2.olympus — 2026-12-23

Olympus contest release: mobile play, face gods, and end-of-match signature moves.

### Play

- Compact mobile layout with a GitHub header link, bottom match sheet, and touch hints
- Critical CSS in the document head to stop the unstyled flash

### Olympus

- Ares, Aphrodite, Athena, and Zeus hold the four faces
- Favor bars, temple counts, divine orders, and omen banners
- End of contest god signature moves, scored by face-local best effort

## 0.1.genesis — 2026-12-23

First playable TensorChess release.

### Board

- Rotatable tetrahedral board with four triangular faces and 256 clickable cells
- Staunton-style pieces that stand upright on each face
- Stage colors drawn from the gitwork palette: zinc, teal, pitch green, and gold

### Rules

- Extractable rules engine with chess, Monopoly buy/rent, and vertex twists
- LIFE win after the turn limit: face coherence minus conflict
- `SkipChess` when the current side has no legal chess move

### Play

- Local 2 player lobby with named seats and a handoff screen
- Match history saved in IndexedDB and resumable from the lobby
- Simulation mode where both sides play a greedy LIFE-score policy, with pause and resume

### Ranking and ambience

- Extractable Omegabet ranking from `Ω1 Infyn` to `Ω52 Omne`
- Tendts — Cosmic Swimmer original mix on mount, with a tempo-synced infinity ball and clamped volume
- Infinity ball completes one lap every two bars of the 114 BPM original and pulses on the half-note

### Ship

- Public repo at [gitwork-oss/TensorChess](https://github.com/gitwork-oss/TensorChess)
- Playable build at [gitwork-oss.github.io/TensorChess](https://gitwork-oss.github.io/TensorChess/)
