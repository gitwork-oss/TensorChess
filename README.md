# TensorChess

A 3D chess game on the four triangular planes of a tetrahedron.

Public repo: [github.com/gitwork-oss/TensorChess](https://github.com/gitwork-oss/TensorChess)

Play: [gitwork-oss.github.io/TensorChess](https://gitwork-oss.github.io/TensorChess/)

The rules engine lives in [`engine/`](engine/) and has no Three.js or DOM imports. The Vite app is only a host adapter.

## Board

- Regular tetrahedron with 4 faces
- Each face is subdivided into a triangular grid with 8 divisions per edge
- 64 cells per face, 256 cells total
- Faces map to LIFE layers: instinct, emotion, logic, spirit

## Turn

Each turn has three phases:

1. **Monopoly** — payday from owned cells, then buy or pay rent after landing
2. **Chess** — move or capture on the triangle graph, including across shared face edges
3. **Twist** — optional 120° rotation of one tetrahedron vertex; pieces and ownership ride with their cells

## Win

After the turn limit, the winner is the player with the higher LIFE score:

`sum(face coherence) - conflict`

## Ambience

The original **Tendts — Cosmic Swimmer** track loops in the background at 114 BPM. The infinity ball completes one lap per bar and pulses on the beat. Playback gain is mapped through a sigmoid and clamped below device volume. Click the infinity sign to stop the music.

The commercial MP3 is not stored in this public repo. For local playback, place the file at `public/audio/tendts-cosmic-swimmer.mp3`.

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
npm test
```

Then open the local Vite URL shown in the terminal.
