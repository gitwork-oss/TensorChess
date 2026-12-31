# TensorChess testing playbook

Use this before a pull request or a release.

## Default gate

From the repo root:

```bash
npm test
npm run build
```

Pages CI runs the same two commands on pushes to `main`.

Automated E2E regression (VS CPU, runner, saves): see [`E2E_PLAYBOOK.md`](E2E_PLAYBOOK.md) and run `npm run test:e2e` after CPU or persistence changes.

## Coverage

We aim for **100% line coverage** on extractable packages and on host logic we can run in Vitest. The Three.js boot shell is excluded from the gate until browser e2e exists.

```bash
npm run test:coverage:core   # engine, rank, net, persist at 100%
npm run test:coverage        # full gate (~95% lines on included host logic)
```

`happy-dom` supplies `window` and DOM APIs for host tests. `fake-indexeddb` backs IndexedDB persistence tests.

Coverage excludes (see `vitest.config.ts`):

- `src/main.ts`, `src/board.ts`, `src/pieces.ts`, `src/godMoves.ts`, `src/ambience.ts`
- Type-only modules and the `COPY` catalog in `engine/src/copy/index.ts`

Integration-style security tests: `src/match/__tests__/lanSecurity.integration.test.ts`.

## Match the change to extra checks

| Area | Also verify |
| --- | --- |
| `engine/`, `rank/`, `net/`, `persist/` | Focused tests in that package; no browser required unless the host adapter changed |
| Lobby, HUD, sanctuary, oracle | Browser pass on `npm run dev`; sanctuary shows **Learn to play**, **Consult the oracle**, and **VS CPU** above LAN, Host/Join asks for **Your name**, compact Consult scrolls the gods into view, phone top bar keeps How it works and Ko-fi/GitHub on screen, footer keeps language, **© Gitwork.dev**, and the global finished-contest total on screen, lobby music stays tappable, credit matches the current CC track, landscape lobby shows Learn/Consult/VS CPU/Host/Join, tablet portrait uses the compact HUD and pinch copy, and after a match **Return to lobby** is visible without opening Match. If the Gitwork play-count GET fails, the footer hides that number |
| Guided tutorial, How it works scoring | **Learn to play** runs the coach through one ivory turn; favor and epilogue copy match the expanded **How it works** dialog; spot-check one non-English locale for new `tutorial.*` and `how.economy*` / `how.life*` keys |
| Match transcript | Finish a CPU or oracle contest, open **Transcript**, copy text and JSON; from the lobby open **Transcript** on a saved contest, including a mid-game save |
| VS CPU, contest policy, `SimulationRunner` | `npm run test:e2e` ([`E2E_PLAYBOOK.md`](E2E_PLAYBOOK.md)); then browser pass below |
| VS CPU presentation | Browser pass on VS CPU: a human move slides and the camera follows the destination face, a drag yields follow until the next play, after the turn the stage tilts so the next player is in view, the CPU waits then slides, and a far-face play stays visible. Repeat the watch check on a compact viewport |
| Copy or locales | [`COPY_I18N_PLAYBOOK.md`](COPY_I18N_PLAYBOOK.md); `npm test` (catalog tests) |
| LAN relay, join URL, addresses | [`NETWORK_PLAYBOOK.md`](NETWORK_PLAYBOOK.md); `npm run lan` and `/lan-info` |
| LAN / WebRTC security parsers | `npm test` (`net/src/__tests__/gameState.test.ts`, `src/match/__tests__/lanSecurity.integration.test.ts`) |
| Pages invite, WebRTC | [`NETWORK_PLAYBOOK.md`](NETWORK_PLAYBOOK.md) Pages section; Pages base preview from [`LOCAL_DEV_PLAYBOOK.md`](LOCAL_DEV_PLAYBOOK.md) |
| Ship / version bump | [`SHIPPING_PLAYBOOK.md`](SHIPPING_PLAYBOOK.md) |

## Vitest layout

Tests live under:

- `engine/src/**/__tests__`
- `rank/src/**/__tests__`
- `net/src/**/__tests__`
- `persist/src/**/__tests__`
- `src/**/__tests__`
- `scripts/**/__tests__`

LAN session and invite coverage includes `src/match/__tests__/`.

## Flaky parallel runs

If `src/sim/__tests__/policy.test.ts` times out under the default parallel runner but passes alone, retry with:

```bash
npx vitest run --no-file-parallelism
```

Report that in the PR if CI ever shows the same failure.

## Browser smoke (manual)

1. Leave or enter the sanctuary and confirm the overlay behavior
2. Confirm the sanctuary shows **Consult the oracle** and **VS CPU** side by side above Host/Join, with no Olympian/Underworld name fields until LAN setup. VS CPU asks which army to lead. Host/Join sit side by side like the compact lobby
3. Start an oracle contest or resume a saved match if persistence changed
4. On a phone-sized viewport, tap **Consult the oracle** and confirm the lobby scrolls the four gods into view
5. On a phone-sized viewport, finish a contest and confirm **Return to lobby** is visible in the collapsed HUD, then tap it and confirm the sanctuary overlay returns
6. On 360px and 390px widths, confirm How it works, Ko-fi, and GitHub stay on screen, and the footer keeps language plus **© Gitwork.dev**
7. Open **How it works** from the top bar, confirm host is white, a move is two taps, Escape closes the dialog, then switch to Greek from the footer and confirm **Πώς λειτουργεί**
8. On a compact lobby, confirm the music dock can play, pause, and change volume. Confirm the credit matches the current track. After a track ends, confirm the next credit is one of the other sixty-nine playlist titles.
9. On a phone landscape viewport, confirm **Consult the oracle**, Host, and Join are visible without hunting
10. On a tablet portrait viewport, confirm the play HUD is a bottom sheet and the hint mentions tap and pinch
11. For multiplayer work, run the path documented in [`NETWORK_PLAYBOOK.md`](NETWORK_PLAYBOOK.md)
12. Start **VS CPU**, play a human move, confirm the piece slides and the camera follows, finish the turn and confirm the stage tilts so the next player is in view, drag to orbit during a later follow and confirm the drag wins until the next play, then watch the CPU pause and slide. Confirm a play on a far face stays in view. Repeat on a compact viewport
13. Finish a CPU or oracle contest and open **Transcript** from the HUD. Copy text, copy JSON, and download JSON. Return to the lobby and open **Transcript** on that saved contest. Confirm a mid-game save also opens a transcript that ends with favor so far

## Release

Maintainers add the ship checks from [`SHIPPING_PLAYBOOK.md`](SHIPPING_PLAYBOOK.md) on top of this list.