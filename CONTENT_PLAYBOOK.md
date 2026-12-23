# TensorChess content playbook

Use this for assets that are not covered by the MIT license on source code.

## Code license

TensorChess source and documentation are under the [MIT License](LICENSE) unless a file says otherwise.

## Background music

The lobby loops **Tendts · Cosmic Swimmer** from:

- File: [`public/audio/tendts-cosmic-swimmer.mp3`](public/audio/tendts-cosmic-swimmer.mp3)
- Credit in UI: `music.credit` in catalogs and the infinity control in [`index.html`](index.html)

The MIT license applies to the **code** that plays the file. It does **not** automatically grant rights to redistribute or remix the **recording**.

Before you replace the track, ship a fork with different audio, or use the MP3 outside this project:

1. Confirm you have permission from the rights holder
2. Update credit strings in all seven catalogs if the artist or title changes
3. Note the change in `CHANGELOG.md` when the release ships

Contributors should not commit third-party music without clear rights.

## Visual assets

Favicon, Open Graph image, and board art ship with the repo. When you add large binaries:

- Keep paths under `public/` or documented asset folders
- Avoid unrelated stock assets without license notes in the PR

## User-generated data

Saved contests live in browser storage through [`persist/`](persist/). No server stores match data in the default GitHub Pages deployment.

## Related

- [`SECURITY_PRIVACY_PLAYBOOK.md`](SECURITY_PRIVACY_PLAYBOOK.md): WebRTC and clipboard invites
- [`COPY_I18N_PLAYBOOK.md`](COPY_I18N_PLAYBOOK.md): credit and music labels in catalogs