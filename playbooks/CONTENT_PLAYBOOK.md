# TensorChess content playbook

Use this for assets that are not covered by the MIT license on source code.

## Code license

TensorChess source and documentation are under the [MIT License](../LICENSE) unless a file says otherwise.

## Background music

The lobby plays a 70-track Creative Commons playlist. The first ten tracks are ancestral and ritual rhythms. Ten more tracks match Cosmic Swimmer at 114 BPM. Later additions keep the same CC BY sources. Files live under [`public/audio/`](../public/audio/). Catalog metadata lives in [`src/playlist.ts`](../src/playlist.ts). Credits live in [`public/audio/CREDITS.md`](../public/audio/CREDITS.md). The infinity dock shows the track that is playing.

The next track comes from the hash shuffle in [`src/fairShuffle.ts`](../src/fairShuffle.ts). Each browser commits to a seed, then draws without replacement until the bag of 70 is empty.

**Tendts · Cosmic Swimmer** is not in the playlist. That commercial recording stays out until written redistribution permission is filed. See [`COPYRIGHT_PLAYBOOK.md`](COPYRIGHT_PLAYBOOK.md).

The MIT license applies to the **code** that plays the files. It does **not** automatically grant rights to redistribute or remix a **recording**.

Before you replace a track, ship a fork with different audio, or use a bundled MP3 outside this project:

1. Confirm a license or written grant that allows redistribution
2. Update credit strings in all seven catalogs if the artist or title pattern changes
3. Note the change in `CHANGELOG.md` when the release ships

Contributors should not commit third-party music without clear rights.

## Visual assets

Favicon, Open Graph image, and board art ship with the repo. When you add large binaries:

- Keep paths under `public/` or documented asset folders
- Avoid unrelated stock assets without license notes in the PR

Open Graph card:

- Source vector: [`public/og.svg`](../public/og.svg) (Olympus palette from [`src/theme.ts`](../src/theme.ts), tetrahedron faces, seal echo)
- Shipped PNG: [`public/og.png`](../public/og.png) at 1200×630 for `index.html` `og:image` / Twitter cards
- Regenerate after editing the SVG: `rsvg-convert -w 1200 -h 630 public/og.svg -o public/og.png` (requires `librsvg`, e.g. `brew install librsvg`)

## User-generated data

Saved contests live in browser storage through [`persist/`](../persist/). No server stores match data in the default GitHub Pages deployment.

## Related

- [`COPYRIGHT_PLAYBOOK.md`](COPYRIGHT_PLAYBOOK.md): redistribution, Cosmic Swimmer, and CC BY music
- [`SECURITY_PRIVACY_PLAYBOOK.md`](SECURITY_PRIVACY_PLAYBOOK.md): WebRTC and clipboard invites
- [`COPY_I18N_PLAYBOOK.md`](COPY_I18N_PLAYBOOK.md): credit and music labels in catalogs
