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

- Run `npm test` and `npm run build` before shipping.
- Pushing `main` to `gitwork-oss/TensorChess` deploys GitHub Pages.
- After every deployment, ping `https://gitwork-oss.github.io/TensorChess/` and confirm the new build is live.
- Do not commit secrets, `.env` files, or `dist/`.
- Release steps live in [`SHIPPING_PLAYBOOK.md`](SHIPPING_PLAYBOOK.md). LAN host and join checks live in [`NETWORK_PLAYBOOK.md`](NETWORK_PLAYBOOK.md).
- Local ports and dev modes live in [`LOCAL_DEV_PLAYBOOK.md`](LOCAL_DEV_PLAYBOOK.md). Copy and locales live in [`COPY_I18N_PLAYBOOK.md`](COPY_I18N_PLAYBOOK.md).
- Contribution and pull request rules live in [`CONTRIBUTING.md`](CONTRIBUTING.md). Source is MIT ([`LICENSE`](LICENSE)); assets may differ ([`CONTENT_PLAYBOOK.md`](CONTENT_PLAYBOOK.md)). Music rights live in [`COPYRIGHT_PLAYBOOK.md`](COPYRIGHT_PLAYBOOK.md).
