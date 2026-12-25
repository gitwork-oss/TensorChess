# TensorChess LAN network playbook

Use this when two champions cannot host, join, or stay in a LAN contest.

There are two play paths. GitHub Pages uses an in-browser invite handshake. The host tab runs the room, the guest returns an answer, and the match then travels over a WebRTC data channel. Same-Wi-Fi play can still use `npm run lan`. That process serves the app and the WebSocket relay on port `8787`. `npm run dev` on port `5173` is a local preview and has no relay.

Host is Olympian. Guest is Hades. On `npm run lan`, both devices open the same LAN server on the same Wi-Fi and the guest joins with the four-character room code. On Pages, the guest pastes the host invite, then the host pastes the guest answer. The host tab must stay open.

## Start a Pages contest

1. Both champions open `https://gitwork-oss.github.io/TensorChess/`.
2. Host chooses **Host a LAN contest**. The waiting room prints the Pages URL, the room code, and the invite.
3. Guest pastes that invite, or opens the copied invite link, then chooses **Join a LAN contest**.
4. Guest copies the answer and sends it back to the host.
5. Host pastes the answer and chooses **Accept answer**.
6. After the guest joins, the host HUD should say **Your turn, {host}**. The guest HUD should say **Waiting for {host}**.

Keep the host tab open for the whole contest. If that tab closes, the room ends.

## Start a LAN contest

1. On the host machine, from the repo root:

```bash
npm run lan
```

2. Confirm the relay is up:

```bash
curl -sS http://127.0.0.1:8787/lan-info
curl -sS -o /dev/null -w "app %{http_code}\n" http://127.0.0.1:8787/
```

`/lan-info` returns JSON with `port` and `urls`. The first URL is `http://127.0.0.1:8787`. The next URL should be the Wi-Fi join address.

3. Host opens `http://localhost:8787/`, chooses **Host a LAN contest**, and reads the waiting room. It should print **Join at** plus the Wi-Fi URL, not a bridge address.

4. Guest opens that Wi-Fi URL on the phone or second device, enters the room code, and chooses **Join a LAN contest**.

5. After the guest joins, the host HUD should say **Your turn, {host}**. The guest HUD should say **Waiting for {host}**. The guest cannot move on the host's turn.

6. Optional: open **Opponent chat** in the play HUD, send a short message from each side, and confirm it appears without breaking moves. If chat says it is unavailable, the match should still play.

## In-match chat (LAN and Pages)

- Chat is only visible during an active LAN contest (not in the lobby, waiting room, CPU, or oracle sim).
- **Pages**: chat rides a second labeled WebRTC data channel on the same peer connection as the game tunnel (`tensorchess-chat`).
- **`npm run lan`**: chat uses a separate WebRTC peer link. The WebSocket relay forwards opaque `peerSignal` JSON only. It never parses chat text.
- If negotiation fails, chat shows as unavailable and play continues.

### Debug LAN chat in the browser

In `npm run dev` or `npm run lan`, open DevTools Console and filter `tensorchess-peer-chat`. You should see a sequence like:

1. `negotiation-start` on host and guest
2. `hello-sent` / `hello-received` / `offer-sent` / `offer-applied` / `answer-sent` / `answer-applied`
3. `channel-open` and `ui-open` on **both** tabs
4. `send-ok` after a message

To force logs on a production build, run `localStorage.setItem('tensorchess-peer-chat-debug', '1')` and reload.

If the guest stops at `offer-applied` without `datachannel` or `channel-open`, the SDP or ICE path is still broken. If you see `send-blocked` with `state` not `open`, the UI correctly refused a premature send.

Smoke both paths before shipping chat changes:

1. **LAN**: two tabs on `http://127.0.0.1:8787/` after `npm run lan`, host and guest, exchange one message each.
2. **Pages**: two browser profiles or devices on the live Pages URL, full invite and answer handshake, exchange one message each.

## Find the address a phone can open

Do not trust the first non-localhost address the Mac reports. On this Mac the interfaces have been:

| Interface | Address | Role |
| --- | --- | --- |
| `en0` | `192.168.1.165` | Wi-Fi. Phones on the same network can reach this. |
| `bridge0` | `192.168.2.1` | Virtual bridge. Phones cannot join here. |
| `bridge100` | `192.168.3.1` | Virtual bridge. Phones cannot join here. |
| default gateway | `192.168.1.1` | Router for the Wi-Fi route. |

Those addresses can change. Recheck them every time:

```bash
route -n get default
ifconfig | awk '/^[a-z0-9]/{iface=$1} /inet /{print iface, $2}'
curl -sS http://127.0.0.1:8787/lan-info
```

The default route `interface` is the one the phone should use. On this Mac that has been `en0`. Then confirm the app answers on that address:

```bash
curl -sS -o /dev/null -w "wifi %{http_code}\n" http://<wifi-ip>:8787/
```

The waiting room uses `preferredLanJoinUrl`. If the host opened localhost, it prints the first non-loopback URL from `/lan-info`. If the host already opened a LAN address, it prints the page origin.

`/lan-info` ranks addresses with `orderLanAddresses`:

- Prefer the default-route IPv4 address from a UDP probe to `1.1.1.1:53`
- Prefer physical interfaces such as `en0`, `eth`, `wlan`
- Rank virtual interfaces last: `bridge`, `utun`, `awdl`, `llw`, `vmnet`, `docker`, `tun`, `tap`, and similar

## Troubleshooting steps from the 2026-12-23 LAN session

### 1. Check whether LAN is actually running

Symptom: lobby Host or Join fails, or the page is the GitHub Pages build.

Checks:

```bash
lsof -nP -iTCP:8787 -sTCP:LISTEN
lsof -nP -iTCP:5173 -sTCP:LISTEN
curl -sS http://127.0.0.1:8787/lan-info
```

What we found:

- LAN work lives in `net/`, `scripts/lanRelayPlugin.ts`, `scripts/lanAddresses.ts`, `vite.lan.config.ts`, and the Pages peer files under `src/match/`
- The live Pages site hosts a room in the browser. It does not run `npm run lan`.
- Port `5173` is the usual Vite preview. Port `8787` is the LAN server with `strictPort: true`

If `8787` is already taken, stop the old LAN process, then start `npm run lan` again. After a relay or address-plugin change, restart `npm run lan`. The old process keeps the previous join-URL logic.

### 2. Phone cannot open the printed join URL

Symptom from the session: the waiting room said **Join at http://192.168.2.1:8787**, and the phone on the same Wi-Fi could not open it.

Checks:

```bash
route -n get default
ifconfig | awk '/^[a-z0-9]/{iface=$1} /inet /{print iface, $2}'
curl -sS http://127.0.0.1:8787/lan-info
```

What we found:

- `192.168.2.1` belonged to `bridge0`, a virtual interface on the Mac
- Wi-Fi was `en0` at `192.168.1.165`
- The default route went through `192.168.1.1` on `en0`
- The phone needed `http://192.168.1.165:8787`

A phone on the same Wi-Fi cannot use `localhost`, `127.0.0.1`, or a bridge address from the host Mac.

### 3. Why the waiting room printed the wrong URL

Symptom: the UI kept saying **Join at http://192.168.2.1:8787** even after we knew that address was wrong.

What we found:

- `/lan-info` used to collect every non-internal IPv4 address and keep insertion order
- On this Mac that list was localhost, then `bridge0`, then `en0`, then `bridge100`
- The lobby dropped localhost and printed the first remaining URL
- Nothing checked which interface was the actual Wi-Fi route

The fix ranks the default-route Wi-Fi address first and keeps bridge addresses off the join line. After that change, `/lan-info` returned:

```text
http://127.0.0.1:8787
http://192.168.1.165:8787
http://192.168.2.1:8787
http://192.168.3.1:8787
```

The waiting room then printed **Join at http://192.168.1.165:8787**.

If the printed URL is still a bridge address, the LAN server is stale. Restart `npm run lan` and read `/lan-info` again.

### 4. Host and guest can open the page, but the room never starts

Checks:

- For `npm run lan`, both devices opened the LAN server on `8787`, not Pages and not `5173`
- For Pages, the guest pasted the host invite and the host accepted the guest answer
- Guest used the room code from the host waiting room on the Wi-Fi path
- `curl` to `/lan-info` works from the host on the Wi-Fi path
- The guest browser can open `http://<wifi-ip>:8787/` on the Wi-Fi path

The client connects to the same origin WebSocket path `/lan`. If the page loads and Host or Join still fails with **Could not reach the LAN relay**, the HTTP page is up and the socket upgrade is not.

Two browser tabs on the host machine can prove the relay: host one tab, join the other with the room code. That check passed in the session. A full LAN turn after a real move was not confirmed end to end.

### 5. A LAN match drops back to the lobby

What we found:

- A dense automated board scan reset both LAN tabs during verification
- If the other champion leaves, the lobby shows **The other champion left the contest**
- If the socket closes, the session resets with **The LAN relay closed**

For a clean retest, stop leftover `npm run lan` processes, close leftover TensorChess tabs, start one LAN server, then host and join again.

### 6. Seat lock and turn copy

After join:

- Host is white / Olympian and may act only on Olympian's turn
- Guest is black / Hades and may act only on Hades' turn
- HUD copy is **Your turn, {seat}** or **Waiting for {seat}**
- LAN matches skip the pass-the-device overlay

If the guest can move on the host's turn, the seat lock is broken. If both devices show the same "your turn" line, the HUD is not using the local LAN seat.

## Command card

```bash
# listeners
lsof -nP -iTCP:8787 -sTCP:LISTEN
lsof -nP -iTCP:5173 -sTCP:LISTEN

# route and addresses
route -n get default
ifconfig | awk '/^[a-z0-9]/{iface=$1} /inet /{print iface, $2}'

# relay and app
curl -sS http://127.0.0.1:8787/lan-info
curl -sS -o /dev/null -w "app %{http_code}\n" http://127.0.0.1:8787/
curl -sS -o /dev/null -w "wifi %{http_code}\n" http://<wifi-ip>:8787/

# start
npm run lan
```

## Code map

- `net/src/protocol.ts`: room messages, `/lan`, `/lan-info`
- `net/src/relay.ts`: in-memory rooms, host authority, seat checks
- `net/src/addresses.ts`: join URL ranking
- `scripts/lanAddresses.ts`: interface list and default-route probe
- `scripts/lanRelayPlugin.ts`: Vite plugin for the relay and `/lan-info`
- `vite.lan.config.ts`: LAN host, port `8787`
- `src/lanAccess.ts`: Pages detection and printed join URL
- `src/match/lanSession.ts`, `src/match/lanTransport.ts`: host and guest session
- `src/match/hostRelayTransport.ts`: in-tab `LanRelay` for a Pages host
- `src/match/pagesLan.ts`, `src/match/webrtcPeer.ts`, `src/match/invite.ts`: Pages invite handshake and data channel
- `src/match/peerChat.ts`, `src/match/lanPeerChatNegotiation.ts`, `src/match/peerSignaling.ts`: in-match chat over WebRTC; `net/src/protocol.ts` `peerSignal` on LAN WS

## Threat model (read before untrusted Wi-Fi)

TensorChess LAN play is built for friends on a trusted network or a deliberate Pages invite between two champions. It is not a hardened multiplayer backend.

| Risk | Pages (WebRTC) | `npm run lan` |
| --- | --- | --- |
| Join credential | The invite and answer blobs are join capabilities. Anyone with the blob can try to complete the handshake. The host must paste and accept the guest answer. | The four-character room code is short. The first guest on that code takes the seat. |
| Authority | The host browser runs `LanRelay`. Guests only send commands; the relay applies engine rules and turn checks. | Same relay logic on the LAN WebSocket. There is no TLS on local `ws://`. |
| Malformed wire data | Client and server messages are size-capped and parsed strictly. Invalid state shapes are rejected before they update the session. | Same parsers on the socket. |
| Host dishonesty | A malicious host can always lie outside the protocol. Guests trust state broadcasts from the host path. | Same. |

Do not run `npm run lan` on coffee-shop or conference Wi-Fi unless you accept neighbor join attempts. Prefer Pages invites shared privately if you need cross-network play without exposing a LAN relay.

Protocol limits and parsers live in `net/src/protocol.ts`, `net/src/gameState.ts`, and `net/src/cells.ts`. Security-focused Vitest coverage lives in `net/src/__tests__/gameState.test.ts`, `net/src/__tests__/protocol.test.ts`, and `src/match/__tests__/lanSecurity.integration.test.ts`.

## Confirmed after the follow-up session

- Two browser tabs on the host machine can host and join a `npm run lan` contest. The waiting room prints the Wi-Fi URL.
- Pages contests use an invite and answer. The host tab runs the room.
- After join, the host HUD says **Your turn, Olympian** and the guest HUD says **Waiting for Olympian**.
- A live relay contest on port `8787` completed Olympian's move, buy, and twist, then Hades' reply. Host and guest stayed on the same state and command history.
- Illegal commands stay in play. The host catches the failure and shows it as an omen instead of dropping the contest.
- Shipping steps live in [`SHIPPING_PLAYBOOK.md`](SHIPPING_PLAYBOOK.md).
- Local commands and ports live in [`LOCAL_DEV_PLAYBOOK.md`](LOCAL_DEV_PLAYBOOK.md).
