# TensorChess copyright playbook

Use this when you add, replace, or ship audio, images, or other bundled assets.

## Code and docs

TensorChess source and documentation are under the [MIT License](../LICENSE) unless a file says otherwise. MIT covers the player code. It does not license a recording, photograph, or other third-party asset that the code happens to load.

## Redistribution

Putting a file in this public repo, in `dist/`, or on GitHub Pages is redistribution. A store download, a stream, or a personal copy is not permission to do that.

Before you commit an asset:

1. Confirm a license or written grant that allows redistribution
2. Record the artist, title, source URL, license, and required credit
3. Keep the credit in the UI and in [`public/audio/CREDITS.md`](../public/audio/CREDITS.md) when the asset is music
4. Note the change in `CHANGELOG.md` when the release ships

Contributors must not commit uncleared third-party music or other uncleared media.

## Cosmic Swimmer

**Tendts · Cosmic Swimmer** is a commercial recording from Public Release, catalog PR19, 2019. This repo has no master or sync grant for that recording.

Do not restore [`public/audio/tendts-cosmic-swimmer.mp3`](../public/audio/tendts-cosmic-swimmer.mp3) until written permission to host the original mix in this repo and on GitHub Pages is filed here. Credit in the UI is not a substitute for that grant.

## Current lobby music

The lobby playlist ships **40** tracks: Kevin MacLeod tracks from [incompetech](https://incompetech.com/music/royalty-free/) plus two tracks from [Free Music Archive](https://freemusicarchive.org/): Sitario by Drake Stafford and Cyberia by JMHBM. Those files are licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/).

CC BY 4.0 lets you share and adapt the tracks if you:

- credit the artist, title, source, and license
- link the license
- say if you changed the file

The shipped MP3s are unmodified copies of the official source files. Catalog metadata lives in [`src/playlist.ts`](../src/playlist.ts). The dock credit follows the track that is playing.

## Adding a track

1. Use a license that allows redistribution, such as CC BY 4.0 or CC0
2. Download from the rights holder's official source
3. Add the file under `public/audio/`
4. Add a catalog entry with `id`, file, title, artist, BPM, license URL, and credit
5. Update all seven catalogs if music labels change, following [`COPY_I18N_PLAYBOOK.md`](COPY_I18N_PLAYBOOK.md)
6. Keep the next-song picker on the hash shuffle in [`src/fairShuffle.ts`](../src/fairShuffle.ts)

## Related

- [`CONTENT_PLAYBOOK.md`](CONTENT_PLAYBOOK.md): bundled assets versus MIT code
- [`COPY_I18N_PLAYBOOK.md`](COPY_I18N_PLAYBOOK.md): credit and music labels
