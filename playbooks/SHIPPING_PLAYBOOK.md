# TensorChess shipping playbook

Use this when a TensorChess change is ready to leave the machine and go live on GitHub Pages.

Pushing `main` to `gitwork-oss/TensorChess` deploys Pages. The live site is `https://gitwork-oss.github.io/TensorChess/`. That host is static. Pages contests run in the host browser. Same-Wi-Fi rooms can still use `npm run lan` on one machine.

## Before the bump

1. Confirm the work belongs in a new release. Do not append later work onto an older `CHANGELOG.md` section.
2. Keep `engine/`, `rank/`, `persist/`, and `net/` extractable. Engine and rank package versions stay independent unless those packages themselves change.
3. User-facing strings belong in `COPY` and all seven catalogs: English, French, Spanish, Chinese, Russian, Polish, and Greek.
4. Run the checks that match the change:
   - `npm test`
   - `npm run build`
   - Browser pass for UI, lobby, and play
   - Test plan from [`TESTING_PLAYBOOK.md`](TESTING_PLAYBOOK.md)
   - LAN pass from [`NETWORK_PLAYBOOK.md`](NETWORK_PLAYBOOK.md) when host, join, relay, invite, or join-URL code changed

## Version

App version style is `0.MINOR.name`, matching `0.1.genesis`, `0.2.olympus`, and `0.3.seal`.

Bump these together:

- `package.json`
- `package-lock.json` (both the top-level `version` and `packages[""].version`)
- `README.md`

Add a new `CHANGELOG.md` section for that version. The name marks the release theme.

## Commit and push

1. Review `git status`, `git diff`, and recent commit messages.
2. Commit the release files. Do not commit secrets, `.env` files, or `dist/`.
3. Push `main` to the `gitwork-oss` remote:

```bash
git push gitwork-oss main
```

`origin` is the personal fork. Pages deploys from `gitwork-oss`.

## Confirm the live build

1. Watch the Pages workflow on `gitwork-oss/TensorChess` until deploy finishes.
2. Ping the live site:

```bash
curl -sS -o /dev/null -w "pages %{http_code}\n" https://gitwork-oss.github.io/TensorChess/
```

3. Confirm the new build is actually live. Fetch the page and a hashed asset, then look for copy or behavior from this release.
4. Open `https://gitwork-oss.github.io/TensorChess/` and check the lobby. Host should create a room and show an invite. Join should accept that invite.

## After a LAN release

After shipping LAN work, prove both play paths:

1. Pages: host on the live site, send the invite, paste the guest answer, then play one full turn
2. Local Wi-Fi:
   - `npm run lan`
   - `curl -sS http://127.0.0.1:8787/lan-info`
   - Host on one device, join from the Wi-Fi URL on the other
   - Play one full turn, including the guest reply

The host Pages tab must stay open. Join-URL ranking, bridge addresses, invite handshake, and relay restarts stay in [`NETWORK_PLAYBOOK.md`](NETWORK_PLAYBOOK.md).

## Command card

```bash
npm test
npm run build
git status
git diff
git log -8 --oneline
git push gitwork-oss main
curl -sS -o /dev/null -w "pages %{http_code}\n" https://gitwork-oss.github.io/TensorChess/
```
