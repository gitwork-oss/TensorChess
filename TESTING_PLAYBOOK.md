# TensorChess testing playbook

Use this before a pull request or a release.

## Default gate

From the repo root:

```bash
npm test
npm run build
```

Pages CI runs the same two commands on pushes to `main`.

## Match the change to extra checks

| Area | Also verify |
| --- | --- |
| `engine/`, `rank/`, `net/`, `persist/` | Focused tests in that package; no browser required unless the host adapter changed |
| Lobby, HUD, sanctuary, oracle | Browser pass on `npm run dev` |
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

LAN session and invite coverage includes `src/match/__tests__/`.

## Flaky parallel runs

If `src/sim/__tests__/policy.test.ts` times out under the default parallel runner but passes alone, retry with:

```bash
npx vitest run --no-file-parallelism
```

Report that in the PR if CI ever shows the same failure.

## Browser smoke (manual)

1. Leave or enter the sanctuary and confirm the overlay behavior
2. Start an oracle contest or resume a saved match if persistence changed
3. For multiplayer work, run the path documented in [`NETWORK_PLAYBOOK.md`](NETWORK_PLAYBOOK.md)

## Release

Maintainers add the ship checks from [`SHIPPING_PLAYBOOK.md`](SHIPPING_PLAYBOOK.md) on top of this list.