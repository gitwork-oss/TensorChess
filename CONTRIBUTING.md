# Contributing to TensorChess

Thanks for helping with TensorChess. This guide covers the project rules and how to open a pull request against [gitwork-oss/TensorChess](https://github.com/gitwork-oss/TensorChess).

Play the live build at [gitwork-oss.github.io/TensorChess](https://gitwork-oss.github.io/TensorChess/). Pages contests use an in-browser invite handshake. Same-Wi-Fi rooms can still use `npm run lan` on one machine.

## Getting started

Use Node.js 22, matching the Pages workflow.

```bash
git clone https://github.com/gitwork-oss/TensorChess.git
cd TensorChess
npm install
npm test
npm run dev
```

`npm run dev` serves a local preview on port `5173`. `npm run lan` serves the app and the LAN relay on port `8787`.

Fork the repo if you do not have push access to `gitwork-oss/TensorChess`. Keep `main` up to date with the public repo before you branch.

## Architecture

Keep these layers separate:

- `engine/` owns topology, turns, LIFE scoring, and `COPY`. No Three.js or DOM imports.
- `rank/` owns Omegabet ranking. No Three.js or engine board rendering.
- `persist/` owns match storage behind `MatchRepository`.
- `net/` owns the LAN room protocol and authoritative relay. No Three.js or DOM imports.
- `src/` is the host adapter: board, HUD, lobby, simulation, ambience, and Olympus presentation.

Face gods live in `src/olympus.ts`: face 0 Ares, 1 Aphrodite, 2 Athena, 3 Zeus. God impact is face-local only: pieces, temples, captures, and buys on that face. LIFE coherence decides the mortal contest. Face-local impact decides the winning god. See [`GAME_DESIGN_PLAYBOOK.md`](playbooks/GAME_DESIGN_PLAYBOOK.md) for turn phases, tuning, and what belongs in `engine/` versus `src/`.

Signature moves stay procedural Three.js in the existing tick loop. Keep animation in that loop.

Keep `engine/`, `rank/`, `persist/`, and `net/` extractable.

## Code

- Write tests for new functionality. Tests exist to catch bugs.
- If a value is unknown, throw or surface the error.
- Use try/catch where a throw would otherwise break play, persistence, or boot.
- Keep em dashes out of code and catalogs.
- Put user-facing strings in `COPY` or the Olympus omen helpers.
- When you add or remove copy, follow [`COPY_I18N_PLAYBOOK.md`](playbooks/COPY_I18N_PLAYBOOK.md): update all seven catalogs and keep English aligned with `COPY`.

## Checks before a pull request

Run these from the repo root:

```bash
npm test
npm run build
```

Use [`TESTING_PLAYBOOK.md`](playbooks/TESTING_PLAYBOOK.md) to pick extra checks for your change.

For UI, lobby, or play changes, open the app in a browser and exercise the changed flow. Check nearby screens that share the same state.

For LAN host, join, relay, invite, or join-URL changes, follow [`NETWORK_PLAYBOOK.md`](playbooks/NETWORK_PLAYBOOK.md). For `npm run lan`, confirm `/lan-info` ranks the Wi-Fi address first, then host and join, then play one full turn including the guest reply. For Pages, host a contest, pass the invite and answer, then play one full turn.

Use [`LOCAL_DEV_PLAYBOOK.md`](playbooks/LOCAL_DEV_PLAYBOOK.md) when you are unsure which port or command to run.

Pages CI currently runs `npm test` and `npm run build` on pushes to `main`. Run those commands locally before you open the pull request. For VS CPU, `SimulationRunner`, or saved-match validation, also run `npm run test:e2e` ([`E2E_PLAYBOOK.md`](playbooks/E2E_PLAYBOOK.md)).

## Issues

File bugs and feature requests on [gitwork-oss/TensorChess issues](https://github.com/gitwork-oss/TensorChess/issues). Use [`ISSUE_PLAYBOOK.md`](playbooks/ISSUE_PLAYBOOK.md) for the body template, LAN chat debug notes, and the security reporting path. Link issues from pull requests with `Fixes #number` when the change closes them.

## Pull requests

Target `main` on `gitwork-oss/TensorChess`.

1. Create a branch from current `main`:

```bash
git checkout main
git pull gitwork-oss main
git checkout -b fix/short-topic
```

Use a short branch name that names the work, such as `fix/lan-join-url` or `feat/oracle-copy`.

2. Make the change, with tests for new functionality.
3. Run `npm test` and `npm run build`.
4. Commit with a message that says why the change exists. Recent releases use messages such as `Ship TensorChess 0.7.lan with two-device contests, Wi-Fi join URLs, and playbooks for LAN and Pages deploys.`
5. Push the branch:

```bash
git push -u origin HEAD
```

If `origin` is your fork, that push goes to the fork. If you have write access to the public repo, push the branch to `gitwork-oss`.

6. Open the pull request against `gitwork-oss/TensorChess` `main`:

```bash
gh pr create --repo gitwork-oss/TensorChess --base main --title "the pr title" --body "$(cat <<'EOF'
## Summary
- What changed and why

## Test plan
- [ ] npm test
- [ ] npm run test:e2e (if VS CPU, runner, or local saves changed)
- [ ] npm run build
- [ ] Browser or LAN checks that match the change

EOF
)"
```

You can also open the pull request from the GitHub compare page for your branch.

A useful pull request includes:

- The problem and the change
- The checks you ran
- Screenshots or a short note for UI changes
- LAN notes when host, join, or the relay changed

Leave version bumps and changelog sections for the release. Maintainers ship from [`SHIPPING_PLAYBOOK.md`](playbooks/SHIPPING_PLAYBOOK.md).

## What stays out of git

Do not commit secrets, `.env` files, `node_modules/`, or `dist/`.

## Releases

App version style is `0.MINOR.name`, matching `0.1.genesis`, `0.6.sanctuary`, and `0.7.lan`.

A release bumps `package.json`, `package-lock.json`, and `README.md` together, adds a new `CHANGELOG.md` section, and lands on `main`. Pushing `main` to `gitwork-oss/TensorChess` deploys GitHub Pages. After deploy, ping `https://gitwork-oss.github.io/TensorChess/` and confirm the new build is live.

Engine and rank package versions stay independent unless those packages themselves change.

## Playbooks

- [`playbooks/README.md`](playbooks/README.md): index of all playbooks
- [`LOCAL_DEV_PLAYBOOK.md`](playbooks/LOCAL_DEV_PLAYBOOK.md): dev server, ports, and Pages-style preview
- [`COPY_I18N_PLAYBOOK.md`](playbooks/COPY_I18N_PLAYBOOK.md): `COPY`, seven catalogs, and locale checks
- [`TESTING_PLAYBOOK.md`](playbooks/TESTING_PLAYBOOK.md): tests and browser smoke before a PR
- [`E2E_PLAYBOOK.md`](playbooks/E2E_PLAYBOOK.md): Vitest VS CPU regression (`npm run test:e2e`)
- [`NETWORK_PLAYBOOK.md`](playbooks/NETWORK_PLAYBOOK.md): LAN host, join, Wi-Fi address, Pages invite handshake, and relay checks
- [`SHIPPING_PLAYBOOK.md`](playbooks/SHIPPING_PLAYBOOK.md): version, commit, Pages deploy, and live-build confirmation
- [`MAINTAINER_PLAYBOOK.md`](playbooks/MAINTAINER_PLAYBOOK.md): remotes, protected `main`, and post-ship checks
- [`CONTENT_PLAYBOOK.md`](playbooks/CONTENT_PLAYBOOK.md): music and assets separate from the MIT license
- [`COPYRIGHT_PLAYBOOK.md`](playbooks/COPYRIGHT_PLAYBOOK.md): redistribution, Cosmic Swimmer, and CC BY credits
- [`SECURITY_PRIVACY_PLAYBOOK.md`](playbooks/SECURITY_PRIVACY_PLAYBOOK.md): WebRTC, LAN, and storage
- [`SECURITY.md`](SECURITY.md): how to report vulnerabilities
- [`AGENTS.md`](AGENTS.md): the same architecture and ship rules for coding agents

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE). Do not commit third-party assets you do not have rights to ship. See [`CONTENT_PLAYBOOK.md`](playbooks/CONTENT_PLAYBOOK.md) and [`COPYRIGHT_PLAYBOOK.md`](playbooks/COPYRIGHT_PLAYBOOK.md).
