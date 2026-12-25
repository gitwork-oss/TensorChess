# TensorChess maintainer playbook

Use this for releases and repo operations. Contributors open pull requests; maintainers ship from `main` on `gitwork-oss/TensorChess`.

## Remotes

- **`gitwork-oss`**: public repo. Pushing `main` deploys GitHub Pages.
- **`origin`**: often a personal fork. Use it for branches and PRs unless you have direct write access to `gitwork-oss`.

## Shipping

Follow [`SHIPPING_PLAYBOOK.md`](SHIPPING_PLAYBOOK.md) end to end:

1. Version bump in `package.json`, `package-lock.json`, and `README.md`
2. New `CHANGELOG.md` section (do not edit older release sections)
3. `npm test` and `npm run build`
4. Commit and `git push gitwork-oss main`
5. Watch the **Deploy GitHub Pages** workflow on `gitwork-oss/TensorChess`
6. Ping `https://gitwork-oss.github.io/TensorChess/` and grep the hashed `assets/index-*.js` for strings from the release

Protected `main` may require explicit approval for direct pushes. Use the project’s approved path when automation blocks the push.

## Pull requests

Review against [`CONTRIBUTING.md`](../CONTRIBUTING.md). Contributors should not bump app version in PRs. Merge when tests pass and the test plan matches the change type ([`TESTING_PLAYBOOK.md`](TESTING_PLAYBOOK.md)).

Public bugs and follow-ups are tracked on GitHub ([`ISSUE_PLAYBOOK.md`](ISSUE_PLAYBOOK.md)).

## Post-merge release

If multiple PRs landed since the last tag-style version, batch them into one release section with a single theme name (`0.MINOR.name`).

## LAN and Pages after ship

From [`SHIPPING_PLAYBOOK.md`](SHIPPING_PLAYBOOK.md):

- Pages: host invite, guest answer, accept, one full turn
- `npm run lan`: Wi-Fi join URL, room code, one full turn

Details stay in [`NETWORK_PLAYBOOK.md`](NETWORK_PLAYBOOK.md).

## License changes

Code uses MIT ([`LICENSE`](../LICENSE)). Asset and music rules live in [`CONTENT_PLAYBOOK.md`](CONTENT_PLAYBOOK.md) and [`COPYRIGHT_PLAYBOOK.md`](COPYRIGHT_PLAYBOOK.md). Do not commit secrets, `.env`, or `dist/`.