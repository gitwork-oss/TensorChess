# TensorChess game design playbook

Use this when you change rules, scoring, gods, copy, or player-facing flow. The **authoritative rules** live in [`engine/`](../engine/). The Vite host in [`src/`](../src/) presents them. Do not duplicate rule logic in the host.

## Fantasy and pillars

- **Board**: chess on a **regular tetrahedron**. Four triangular faces, each an 8-by-8 triangle grid (**256 cells** total).
- **Champions**: **Olympian** (ivory / white) vs **Hades** (dark / black). Host or first seat is Olympian in LAN play.
- **Gods**: each face has a patron from [`src/olympus.ts`](../src/olympus.ts): Ares (instinct), Aphrodite (emotion), Athena (logic), Zeus (spirit). Faces tint the board; they do not assign armies.
- **Two outcomes after 24 turns** (see [`engine/src/config/tuning.ts`](../engine/src/config/tuning.ts)):
  1. **Mortal contest**: higher **LIFE** score (HUD “divine favor”) wins, draws possible.
  2. **Olympus**: **god impact** on the face with the strongest local story (pieces, temples, captures, buys on that face only). **Do not** use LIFE coherence to pick the winning god.

## Board and topology

| Constant | Value | Source |
| --- | --- | --- |
| Faces | 4 | `FACE_COUNT` |
| Divisions per edge | 8 | `FACE_DIVISIONS` |
| Cells per face | 64 | `CELLS_PER_FACE` |
| Total cells | 256 | `CELL_COUNT` |
| Atlas twist | 120° (`twistAngle`) | one vertex per twist phase |

Pieces and **cell ownership** (temples) **ride with cells** when a vertex twists. Moves may cross **shared edges** between faces. Legal moves are computed in [`engine/src/rules/chess/`](../engine/src/rules/chess/).

## Turn structure (engine order)

Each **seat** turn is three **phases** in [`engine/src/pipeline/turn.ts`](../engine/src/pipeline/turn.ts):

1. **Chess** (`phase: "chess"`) — move or capture; optional `SkipChess` where legal.
2. **Temple tribute** (`phase: "buy"`) — if the landing cell can be bought, **consecrate** (`BuyCell`) or **skip tribute** (`SkipBuy`). Rent is collected on landing before buy is offered.
3. **Atlas** (`phase: "twist"`) — **rotate one vertex** 120° or **hold the world** (`SkipTwist`).

When the twist phase completes, `finishTurn`:

- Advances **ply** and **seat** (Olympian / Hades).
- Runs **payday** on owned cells for the **incoming** seat (`applyPayday`).
- Refreshes LIFE scores and affect.
- Ends the match at **`turnLimit`** plies (24) with `pickWinner`.

User-facing phase labels are in [`engine/src/copy/index.ts`](../engine/src/copy/index.ts) (`COPY.phase`). Keep them aligned with engine phases when you rename copy.

## Economy (temple layer)

Tuning in [`engine/src/config/tuning.ts`](../engine/src/config/tuning.ts):

- Starting cash, buy price, rent, payday per owned cell.
- **Buy** only in the buy phase on the pending landing cell.
- **Bankruptcy** and rent feed **conflict** in LIFE scoring.

Monopoly rules live under [`engine/src/rules/monopoly/`](../engine/src/rules/monopoly/). Change tuning before adding special cases.

## LIFE scoring (mortal winner)

Implemented in [`engine/src/pipeline/score.ts`](../engine/src/pipeline/score.ts):

- Per face **coherence** from piece **presence**, **owned cells**, and player **affect** (love, hate, loyalty, respect, fear, jealousy from the LIFE equation registry).
- Minus **conflict** from captures, rent paid, bankruptcy, jealousy.
- **Total** = sum(coherence) − conflict. HUD favor bars use [`favorShare`](../src/olympus.ts) on `state.scores`.

Affect updates from the event stream via [`engine/src/equations/`](../engine/src/equations/). New formulas need registry entries and tests.

## God impact (Olympus winner)

Implemented in [`godImpact`](../src/olympus.ts) after the match ends:

- Replay history for **captures** and **buys** per face.
- **Impact** = weighted presence, temples, face-local captures, face-local buys (`GOD_IMPACT_WEIGHTS`).
- Highest impact face wins the god banner; ties break on winner presence on that face, then face index.

Presentation (omens, signature moves) stays in `src/`; weights and replay logic stay next to `godImpact` unless you move them into `engine/` deliberately.

## Play modes (design intent)

| Mode | Intent | Authority |
| --- | --- | --- |
| **VS CPU** | Single-device practice; difficulty selects CPU policy | `src/` + engine |
| **LAN / Pages contest** | Two humans; Olympian hosts | `net/` relay + engine commands |
| **Consult the oracle** | Watch Oracle vs Shade; optional god picker biases presentation | [`src/sim/`](../src/sim/) |
| **Saved contests** | Resume local matches | [`persist/`](../persist/) |

Network and trust boundaries: [`NETWORK_PLAYBOOK.md`](NETWORK_PLAYBOOK.md), [`SECURITY_PRIVACY_PLAYBOOK.md`](SECURITY_PRIVACY_PLAYBOOK.md).

## Host UX (presentation only)

These affect comfort and clarity, **not** rules:

- **Sanctuary**: lobby overlay vs bare board (`Leave` / `Enter the sanctuary`).
- **Input**: tap piece then cell; drag rotates the camera (drag is not a tap).
- **Omens**: short feedback from [`omenBetween`](../src/olympus.ts) on captures, temples, phase changes, match end.
- **Signature moves**: procedural Three.js in the tick loop (no GSAP / Lottie / sprite libraries).
- **Mobile**: compact HUD sheet, footer hidden during play, top music dock on narrow viewports (see changelog and `src/style.css`).

Do not gate legality or scoring in UI code. Surface errors with omens or thrown messages from the session layer.

## Changing the design

| Goal | Where to work | Also update |
| --- | --- | --- |
| Turn order, legality, win | `engine/src/pipeline/turn.ts`, rules packages | Engine tests under `engine/src/**/__tests__` |
| Balance (cash, rent, limit) | `engine/src/config/tuning.ts` | Tests that lock tuning; README counts if marketing numbers change |
| LIFE formulas | `engine/src/equations/` | `score.test.ts`, equation catalog tests |
| God weights | `GOD_IMPACT_WEIGHTS` in `olympus.ts` | `olympus.test.ts` |
| Player-facing strings | `engine/src/copy/index.ts` + seven `messages/*.json` | [`COPY_I18N_PLAYBOOK.md`](COPY_I18N_PLAYBOOK.md) |
| God names / face colors | `src/olympus.ts`, board materials | Copy parity if labels change |

Extractable packages (`engine/`, `rank/`, `persist/`, `net/`) must not import Three.js or DOM.

## Tests as design spec

- **Turn pipeline**: [`engine/src/pipeline/__tests__/turn.test.ts`](../engine/src/pipeline/__tests__/turn.test.ts)
- **Scoring**: [`engine/src/pipeline/__tests__/score.test.ts`](../engine/src/pipeline/__tests__/score.test.ts)
- **God impact**: [`src/__tests__/olympus.test.ts`](../src/__tests__/olympus.test.ts)
- **Regression**: `npm test`; CPU and saves: [`E2E_PLAYBOOK.md`](E2E_PLAYBOOK.md)

When you add a rule, add a test that would fail if the rule regressed. Avoid tests that only mirror the implementation line by line.

## Related docs

- Overview and combinatorics: [`README.md`](../README.md)
- Contributor architecture: [`CONTRIBUTING.md`](../CONTRIBUTING.md), [`AGENTS.md`](../AGENTS.md)
- Player-facing how-to: in-app **How it works** and **Learn to play** guided tutorial (keep consistent with this playbook)
- Shipping rule changes: [`SHIPPING_PLAYBOOK.md`](SHIPPING_PLAYBOOK.md), [`TESTING_PLAYBOOK.md`](TESTING_PLAYBOOK.md)