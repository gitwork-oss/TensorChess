# TensorChess

A 3D chess game on the four triangular planes of a tetrahedron.

Version: `0.10.gratitude`

Changelog: [`CHANGELOG.md`](CHANGELOG.md)

Public repo: [github.com/gitwork-oss/TensorChess](https://github.com/gitwork-oss/TensorChess)

Play: [gitwork-oss.github.io/TensorChess](https://gitwork-oss.github.io/TensorChess/)

Support: [ko-fi.com/darula_hpp](https://ko-fi.com/darula_hpp) (tips via Ko-fi and PayPal)

The rules engine lives in [`engine/`](engine/) and has no Three.js or DOM imports. The Vite app is only a host adapter.

## Board

- Regular tetrahedron with 4 faces
- Each face is subdivided into a triangular grid with 8 divisions per edge
- 64 cells per face, 256 cells total
- Faces map to LIFE layers: instinct, emotion, logic, spirit
- Those faces are held by Ares, Aphrodite, Athena, and Zeus

## Turn

Each turn has three phases:

1. **Monopoly** — payday from owned cells, then buy or pay rent after landing
2. **Chess** — move or capture on the triangle graph, including across shared face edges
3. **Twist** — optional 120° rotation of one tetrahedron vertex; pieces and ownership ride with their cells

## Win

After the turn limit, the winner is the player with the higher LIFE score, shown in the HUD as divine favor:

`sum(face coherence) - conflict`

## Ambience

The original **Tendts — Cosmic Swimmer** track loops in the background at 114 BPM. The infinity ball completes one lap every two bars and pulses on the half-note. Playback gain is mapped through a sigmoid and clamped below device volume. Click the infinity sign to stop the music.

## LAN 2 player

Each champion uses their own device. On GitHub Pages, the host browser runs the room. The host shares an invite, the guest returns an answer, and the two browsers then talk over a WebRTC data channel. On the same Wi-Fi, one machine can still run `npm run lan`, which serves the app on port 8787 and opens a same-origin WebSocket relay. The host plays Olympian. The guest plays Hades. The host relay applies engine commands and broadcasts the new state. Leave the sanctuary closes the lobby overlay so the tetrahedron can be viewed, and Enter the sanctuary brings the lobby back.

Playbooks:

- [`LOCAL_DEV_PLAYBOOK.md`](LOCAL_DEV_PLAYBOOK.md): `dev` vs `lan` vs Pages-style preview
- [`NETWORK_PLAYBOOK.md`](NETWORK_PLAYBOOK.md): host, join, Wi-Fi addresses, Pages invite handshake
- [`TESTING_PLAYBOOK.md`](TESTING_PLAYBOOK.md): checks before a PR or release
- [`SHIPPING_PLAYBOOK.md`](SHIPPING_PLAYBOOK.md): version, deploy, live-build confirmation

Match storage lives in [`persist/`](persist/) behind a `MatchRepository` interface. Oracle contests are written through that adapter so they can be resumed later.

## Simulation

Consult the oracle lets the player pick Ares, Aphrodite, Athena, or Zeus. Both sides then play a face-biased policy that still finishes the LIFE contest, but prefers landings, captures, and buys on that god's face. If another god wins by face-local impact, the oracle recasts until the chosen god prevails or eight recasts are used. Older oracle saves without a preferred face keep the greedy LIFE-score policy. The runner applies one command at a time so the board can be watched, paused, and resumed. If a side has no legal chess move, the engine offers `SkipChess` so the turn can continue.

## Languages

The host serves English, French, Spanish, Chinese, Russian, Polish, and Greek through `use-intl`. A top-bar switcher stores the choice in `localStorage`.

## Ranking

Player rank lives in [`rank/`](rank/) and has no Three.js or game-engine imports. Each player is mapped onto the 52 Omegabets. The highest ranking is the largest Omegabet: `Ω52 Omne`. The lowest is `Ω1 Infyn`.

```ts
import { rankPlayers } from "./rank/src/index.ts";

const ranked = rankPlayers(signals);
// ranked[0] holds the largest Omegabet
```

## Engine API

```ts
import { createGame, legalCommands, apply } from "./engine/src/index.ts";

let state = createGame();
const commands = legalCommands(state);
state = apply(state, commands[0]);
```

## Run

```bash
npm install
npm run dev
npm run lan
npm test
```

Then open the local Vite URL shown in the terminal.

## Contributing

Read [`CONTRIBUTING.md`](CONTRIBUTING.md) for the project rules and how to open a pull request.

## License

Source code and documentation are licensed under the [MIT License](LICENSE).

Background music and other bundled assets may have separate terms. See [`CONTENT_PLAYBOOK.md`](CONTENT_PLAYBOOK.md).