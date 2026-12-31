# TensorChess security and privacy playbook

TensorChess on GitHub Pages is a static client. There is no project-owned game server in the default deployment.

## Pages contests (WebRTC)

- The **host browser** runs the authoritative relay (`LanRelay` in the host tab)
- The **invite** and **answer** blobs carry WebRTC session descriptions. Treat them like join credentials: anyone with the blob can try to join that handshake window
- Game moves travel over an encrypted WebRTC data channel between the two browsers after the handshake
- Optional **Opponent chat** in the play HUD uses a second WebRTC data channel on Pages (same `RTCPeerConnection` as the game tunnel) or a separate peer link on `npm run lan`. Chat text is DTLS-encrypted peer to peer. The relay and Pages host only forward opaque `peerSignal` blobs for ICE and SDP, not chat plaintext
- Chat is not stored on a server, not moderated, and not authenticated beyond completing the same contest join handshake
- **STUN** (public Google STUN in the client) helps with NAT discovery. TensorChess does not ship a TURN relay by default
- The host tab must stay open. Closing it ends the room

## Same-Wi-Fi LAN (`npm run lan`)

- The Node relay on port `8787` sees WebSocket messages for the match protocol and opaque `peerSignal` strings for WebRTC negotiation. It does not parse chat bodies. Run the relay only on networks you trust
- Join URLs come from `/lan-info`. Prefer the Wi-Fi address from [`NETWORK_PLAYBOOK.md`](NETWORK_PLAYBOOK.md)

## Storage and analytics

- Saved contests use browser storage via `persist/`. Saved contests are not uploaded
- Language choice is stored in `localStorage`
- Finished VS CPU, oracle, and LAN contests may POST a contest id and mode to the first-party Gitwork counter at `https://gitwork.dev/api/tensorchess/plays`. The lobby GETs the global finished-contest total from that route. Tutorial finishes and unfinished contests are not reported. LAN and Pages rooms report only from the host
- The browser remembers reported contest ids in `localStorage` so a resumed ended save does not count twice
- Gitwork sees the request IP the same way any first-party API does. No TensorChess account is required
- The repo does not embed third-party analytics in the open-source host

## Support links

- The top bar may link to Ko-fi for voluntary tips. That opens a third-party site in a new tab. Ko-fi and PayPal process any payment. TensorChess does not handle money or track those visits

## In-app policy

- The lobby footer links to **Privacy policy**, a scrollable overlay wired from the `privacy` strings in all seven `messages/*.json` catalogs
- The footer may show a **Product Hunt** badge linking to [producthunt.com/products/tensorchess](https://www.producthunt.com/products/tensorchess). Set `PRODUCT_HUNT_POST_ID` in `src/productHunt.ts` from the maker embed snippet to show the official featured image

## LAN and WebRTC hardening

- LAN and data-channel JSON is capped at 65,536 characters before `JSON.parse`
- `peerSignal` payloads are capped at 16,384 characters. In-match chat messages are capped at 500 characters with a modest on-screen transcript limit
- Server `GameState` payloads must pass strict structural validation in `net/src/gameState.ts`
- Room codes use `crypto.getRandomValues` in `net/src/relay.ts`
- Pages invite blobs in the location hash are length-limited and ignore malformed `decodeURIComponent` input

## Reporting issues

If you find a security problem in this repository, open a private advisory on GitHub for `gitwork-oss/TensorChess` or contact the maintainers through the channel listed in [`SECURITY.md`](../SECURITY.md).

Do not commit API keys, tokens, or `.env` files. [`CONTRIBUTING.md`](../CONTRIBUTING.md) lists what stays out of git.