# TensorChess issue playbook

Use this when you file or triage GitHub issues on [gitwork-oss/TensorChess](https://github.com/gitwork-oss/TensorChess). The public repo is the source of truth for bugs and feature requests.

## When to open an issue

Open an issue when:

- Play, LAN, Pages, saves, or lobby behavior is wrong and you need a tracked repro outside a single PR thread.
- A release shipped but manual verification still fails (automation green, humans red).
- You want a durable RCA, test gap, or follow-up task that should not block an in-flight PR.

Prefer a pull request with a test when the fix is obvious and you can land it the same day. Open an issue first when the repro is flaky, WebRTC or relay timing is involved, or you need maintainer eyes before code changes.

Do not use public issues for secrets, live room codes with untrusted peers, or security exploits. See [Security reports](#security-reports) below.

## Where to file

| Audience | URL |
| --- | --- |
| Players and contributors | https://github.com/gitwork-oss/TensorChess/issues/new |
| Maintainers | Same repo; link issues from PRs and `CHANGELOG.md` when a release documents a known gap |

Forks such as `origin` on a laptop are for branches and PRs. File the issue on **gitwork-oss/TensorChess** so it stays visible after merge.

## Title and labels

Write a short title in plain language. Lead with the surface (LAN, Pages, VS CPU, lobby, i18n) and the broken behavior.

Examples:

- `LAN: guest (Hades) in-match chat shows "Message not sent"`
- `Pages: guest answer paste fails after invite refresh`

Apply GitHub labels when they exist (`bug`, `enhancement`, `documentation`, `help wanted`). If no label fits, omit labels; maintainers can add them.

## Body template

Copy this into the issue description and fill every section. Delete sections that do not apply.

```markdown
## Summary
One or two sentences: what broke and who is affected (host, guest, CPU, locale).

## Expected
What should happen.

## Actual
What happens instead, including any omen or HUD copy (quote the English string if you can).

## Reproduce
Numbered steps. For LAN, include whether both tabs are on `localhost` or a Wi-Fi join URL.

1.
2.
3.

## Environment
- TensorChess version (footer or `package.json`, e.g. `0.34.link`)
- Command: `npm run dev`, `npm run lan`, or GitHub Pages URL
- Browser and OS
- Role: host (Olympian / white) or guest (Hades / black)

## Logs and artifacts
- Console: filter `tensorchess-peer-chat` for LAN chat (see [NETWORK_PLAYBOOK.md](NETWORK_PLAYBOOK.md))
- Network: WebSocket to LAN relay if relevant
- Paste the last ~20 lines; redact names if you want

## Tests
- `npm test` / `npm run test:e2e` on your branch (pass/fail)
- Note if fakes pass but two-browser `npm run lan` fails

## Related
- CHANGELOG section or PR numbers if known
- Playbooks: LOCAL_DEV, NETWORK, E2E, etc.

## Acceptance criteria
Checklist for "done" (e.g. guest can send and receive without omens; new regression test).
```

## Area-specific hints

### LAN and in-match chat

Game moves use the LAN WebSocket relay. Encrypted chat uses a **second** `RTCPeerConnection` and opaque `peerSignal` frames on the same relay. Read [`NETWORK_PLAYBOOK.md`](NETWORK_PLAYBOOK.md) for ports, join URLs, and chat debug steps.

In issues, always state:

- Host vs guest tab
- Whether chat status reached "open" on both sides
- The last `[tensorchess-peer-chat]` step on **each** tab (`negotiation-start` through `send-ok` or `send-failed`)

### Pages browser contests

Host tab keeps the invite; guest uses pasted answer. WebRTC runs in the host browser. Mention invite/answer flow and whether STUN or ad blockers are in play. See [`SECURITY_PRIVACY_PLAYBOOK.md`](SECURITY_PRIVACY_PLAYBOOK.md).

### VS CPU and saves

Include skill, seat, and whether the failure is move legality, CPU move, or persistence. Point to [`E2E_PLAYBOOK.md`](E2E_PLAYBOOK.md) for regression tests.

### Copy and locales

Quote **English** in the issue. Note if other locales are wrong too. Fixes touch `COPY` and all seven `messages/*.json` files ([`COPY_I18N_PLAYBOOK.md`](COPY_I18N_PLAYBOOK.md)).

## Security reports

Do not post exploit details in a public issue. Use [GitHub Security Advisories](https://github.com/gitwork-oss/TensorChess/security/advisories) or email hello@gitwork.dev as described in [`SECURITY_PRIVACY_PLAYBOOK.md`](SECURITY_PRIVACY_PLAYBOOK.md) and the in-app privacy policy.

## Triage (maintainers)

1. Reproduce with the smallest path (`npm run lan` two-tab is the default for LAN chat).
2. Map the report to a layer: `net/` relay, `src/match/` WebRTC glue, `src/` HUD, `engine/`.
3. Add or extend a test that fails without the fix (integration with fakes and, when needed, browser e2e).
4. Link the fixing PR in the issue; close when the acceptance criteria pass on `main` and the live or LAN checklist in [`SHIPPING_PLAYBOOK.md`](SHIPPING_PLAYBOOK.md) is satisfied.

## After the fix

- Add a line under the current `CHANGELOG.md` section if the issue shipped in that release, or reference the issue number in the PR.
- Close the issue with a short comment: root cause, test added, manual pass notes.

## CLI quick reference

```bash
# Create an issue on the public repo from a prepared body file
gh issue create -R gitwork-oss/TensorChess \
  --title "LAN: guest in-match chat fails to send" \
  --body-file /path/to/issue-body.md

# List open issues
gh issue list -R gitwork-oss/TensorChess

# Link from a PR
gh pr create ... --body "Fixes #123"
```