# TensorChess local development playbook

Use this to pick the right dev server and to avoid confusing ports.

## Node

Use Node.js 22, matching the GitHub Pages workflow.

```bash
npm install
```

## Three run modes

| Command | Port | Relay | Host / Join |
| --- | --- | --- | --- |
| `npm run dev` | `5173` | None | LAN buttons reach `/lan` on the same origin and fail without a relay |
| `npm run lan` | `8787` | Node WebSocket `/lan` | Full Wi-Fi LAN path |
| `GITHUB_PAGES=true npm run dev -- --port 5174` | your choice | None | Simulates Pages: browser invite path, no room code field |

Default Vite base is `/`. Pages production uses `/TensorChess/`. Set `GITHUB_PAGES=true` when you need that base path locally.

## Quick checks

Local preview:

```bash
npm run dev
```

LAN server:

```bash
npm run lan
curl -sS http://127.0.0.1:8787/lan-info
```

Pages-style preview:

```bash
GITHUB_PAGES=true npm run dev -- --port 5174 --strictPort
```

Open `http://localhost:5174/TensorChess/`. Host should show **Paste invite**, not only a room code.

## What each path is for

- **5173**: UI, oracle, sanctuary, HUD, and unit tests against logic. Not for two-device LAN.
- **8787**: Same-Wi-Fi contests, `/lan-info` join URLs, and relay integration tests on a live server.
- **Pages base locally**: WebRTC invite handshake and waiting-room copy without deploying.

## Hot reload caveats

Vite HMR can drop LAN WebSocket sessions. If a LAN tab jumps back to the lobby, restart the contest on a fresh tab pair.

After changing `scripts/lanRelayPlugin.ts` or `scripts/lanAddresses.ts`, restart `npm run lan`. An old process keeps the previous relay.

## Related playbooks

- [`NETWORK_PLAYBOOK.md`](NETWORK_PLAYBOOK.md): host, join, Wi-Fi addresses, Pages invite
- [`TESTING_PLAYBOOK.md`](TESTING_PLAYBOOK.md): what to run before a PR
- [`COPY_I18N_PLAYBOOK.md`](COPY_I18N_PLAYBOOK.md): strings and catalogs