# TensorChess E2E playbook

Use this for automated end-to-end regression checks that go beyond unit tests. These suites run in **Vitest** with **happy-dom** and fake timers. They exercise the real session, runner, persistence, and CPU policies without launching Three.js or a browser.

Browser smoke for the full host shell stays in [`TESTING_PLAYBOOK.md`](TESTING_PLAYBOOK.md).

## Run the gate

From the repo root:

```bash
npm run test:e2e
```

The full unit suite already includes the same files:

```bash
npm test
```

Before a release or after VS CPU, simulation runner, match persistence, or contest policy work, run **both**:

```bash
npm run test:e2e
npm test
npm run build
```

CI on `main` runs `npm test` only. `test:e2e` is a focused subset you can run locally in under a minute.

## What is covered

| Suite | File | Scenarios |
| --- | --- | --- |
| VS CPU regression | [`src/e2e/__tests__/vsCpuRegression.e2e.test.ts`](../src/e2e/__tests__/vsCpuRegression.e2e.test.ts) | All four difficulties (human as Hades); Olympian turn then CPU with presentation idle; Hard+ wall-clock search; runner halt and restart; policy fallback; resume saved CPU; damaged save purge and resume rejection |
| LAN peer chat | [`src/e2e/__tests__/peerChatLan.e2e.test.ts`](../src/e2e/__tests__/peerChatLan.e2e.test.ts) | Fake WebRTC LAN negotiation plus Pages-style data-channel chat path |
| LAN relay chat | [`src/e2e/__tests__/peerChatLanRelay.e2e.test.ts`](../src/e2e/__tests__/peerChatLanRelay.e2e.test.ts) | `LanMatchSession` plus `LanRelay` wiring; guest sends after hello race |

Shared helpers live in [`src/e2e/cpuHarness.ts`](../src/e2e/cpuHarness.ts). They mirror host behavior: `LocalMatchSession`, `SimulationRunner`, `PlayPresenter` busy gating, and `cpuPolicyForDifficulty`.

LAN security integration tests remain separate: [`src/match/__tests__/lanSecurity.integration.test.ts`](../src/match/__tests__/lanSecurity.integration.test.ts).

## Add a scenario

1. Prefer extending [`vsCpuRegression.e2e.test.ts`](../src/e2e/__tests__/vsCpuRegression.e2e.test.ts) with a named `it(...)` so the regression gate stays one place.
2. Reuse [`cpuHarness.ts`](../src/e2e/cpuHarness.ts) for human turns, presentation sync, and runner wiring.
3. Use `vi.useFakeTimers()` when testing `SimulationRunner` timing; restore with `vi.useRealTimers()` in `afterEach`.
4. Avoid importing `src/main.ts` or Three.js. E2E stops at the host adapter boundary.

## When tests fail

| Symptom | Likely cause |
| --- | --- |
| `CPU did not play within the e2e deadline` | Runner not scheduled, presentation stuck busy, or search slower than `CPU_HARD_PLUS_SEARCH_MS` budget |
| Hard+ timing failure | Node or millisecond caps in [`src/sim/cpuPolicy.ts`](../src/sim/cpuPolicy.ts) need tuning |
| `saveInvalid` | `parseLocalMatch` rejected stored JSON; check `engine` / `net` state shape |
| Timeout at 60s | Vitest `testTimeout` in [`vitest.e2e.config.ts`](../vitest.e2e.config.ts); profile `policy.choose` |

If `src/sim/__tests__/policy.test.ts` flakes under parallel Vitest, retry with:

```bash
npx vitest run --no-file-parallelism
```

## What is not automated here

- WebGL board, camera, HUD paint, and lobby layout
- Music dock and fair shuffle UI
- Pages or LAN invite handshake in a real browser

Use the browser smoke list in [`TESTING_PLAYBOOK.md`](TESTING_PLAYBOOK.md) and [`NETWORK_PLAYBOOK.md`](NETWORK_PLAYBOOK.md) for those paths.

## Config

- [`vitest.e2e.config.ts`](../vitest.e2e.config.ts): `include` only `src/e2e/**/__tests__/**/*.e2e.test.ts`, 60s default timeout
- [`vitest.config.ts`](../vitest.config.ts): same e2e files included in the full `npm test` run