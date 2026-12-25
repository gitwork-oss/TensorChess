# TensorChess agent guidelines

TensorChess is a Vite + Three.js host around an extractable rules engine. Keep those layers separate.

## Architecture

- `engine/` owns topology, turns, LIFE scoring, and `COPY`. No Three.js or DOM imports.
- `rank/` owns Omegabet ranking. No Three.js or engine board rendering.
- `persist/` owns match storage behind `MatchRepository`.
- `net/` owns the LAN room protocol and authoritative relay. No Three.js or DOM imports.
- `src/` is the host adapter: board, HUD, lobby, simulation, ambience, Olympus presentation.
- Face gods live in `src/olympus.ts`: face 0 Ares, 1 Aphrodite, 2 Athena, 3 Zeus.
- God impact is face-local only: pieces, temples, captures, and buys on that face. Do not use LIFE coherence to pick the winning god.
- Signature moves stay procedural Three.js in the existing tick loop. Do not add GSAP, Lottie, or a sprite library.

## Code

- Write tests for new functionality. Tests exist to catch bugs, not to make a change look green.
- No risky fallbacks. If a value is unknown, throw or surface the error.
- Use try/catch where a throw would otherwise break play, persistence, or boot.
- No em dashes in code.
- User-facing strings belong in `COPY` or the Olympus omen helpers. Take language support into account when adding or removing copy.
- Keep the engine, rank, persist, and net packages extractable.

## Versioning

- App version style is `0.MINOR.name`, matching `0.1.genesis`, `0.2.olympus`, and `0.3.seal`.
- Bump `package.json`, `package-lock.json`, and `README.md` together.
- Add a new `CHANGELOG.md` section for that version. Do not append later work onto an older release.
- Engine and rank package versions stay independent unless those packages themselves change.

## Verify and ship

- Run `npm test`, `npm run test:e2e` when VS CPU, runner, or local save validation changes, and `npm run build` before shipping.
- Pushing `main` to `gitwork-oss/TensorChess` deploys GitHub Pages.
- After every deployment, ping `https://gitwork-oss.github.io/TensorChess/` and confirm the new build is live.
- Do not commit secrets, `.env` files, or `dist/`.
- Use the playbooks below for release, testing, network, copy, assets, and security detail.

## Playbooks

Index: [`playbooks/README.md`](playbooks/README.md).

| Doc | Use when |
| --- | --- |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Opening a PR, branch naming, commits |
| [`LOCAL_DEV_PLAYBOOK.md`](playbooks/LOCAL_DEV_PLAYBOOK.md) | `npm run dev` vs `lan` vs Pages-style preview, ports |
| [`TESTING_PLAYBOOK.md`](playbooks/TESTING_PLAYBOOK.md) | Default `npm test` / build gate, coverage, browser smoke |
| [`E2E_PLAYBOOK.md`](playbooks/E2E_PLAYBOOK.md) | Vitest regression for VS CPU and saves (`npm run test:e2e`) |
| [`NETWORK_PLAYBOOK.md`](playbooks/NETWORK_PLAYBOOK.md) | LAN relay, Wi-Fi join URLs, Pages invite handshake |
| [`SHIPPING_PLAYBOOK.md`](playbooks/SHIPPING_PLAYBOOK.md) | Version bump, changelog, push `gitwork-oss`, live Pages check |
| [`MAINTAINER_PLAYBOOK.md`](playbooks/MAINTAINER_PLAYBOOK.md) | Remotes, merges, maintainer release loop |
| [`COPY_I18N_PLAYBOOK.md`](playbooks/COPY_I18N_PLAYBOOK.md) | `COPY`, seven `messages/*.json` catalogs, parity tests |
| [`CONTENT_PLAYBOOK.md`](playbooks/CONTENT_PLAYBOOK.md) | Bundled assets vs MIT source |
| [`COPYRIGHT_PLAYBOOK.md`](playbooks/COPYRIGHT_PLAYBOOK.md) | Lobby music, CC BY credits, Cosmic Swimmer |
| [`SECURITY_PRIVACY_PLAYBOOK.md`](playbooks/SECURITY_PRIVACY_PLAYBOOK.md) | WebRTC Pages contests, LAN trust, storage, no analytics |
| [`ISSUE_PLAYBOOK.md`](playbooks/ISSUE_PLAYBOOK.md) | GitHub issues on gitwork-oss, repro templates, security path |
| [`GAME_DESIGN_PLAYBOOK.md`](playbooks/GAME_DESIGN_PLAYBOOK.md) | Turn phases, LIFE vs god impact, tuning, UX vs engine boundaries |

Source license: MIT ([`LICENSE`](LICENSE)).
