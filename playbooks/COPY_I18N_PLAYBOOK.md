# TensorChess copy and i18n playbook

Use this when you add, change, or remove user-facing text.

## Where copy lives

- Extractable English defaults: [`engine/src/copy/index.ts`](../engine/src/copy/index.ts) as `COPY`
- English host catalog: [`messages/en.json`](../messages/en.json). The `copy` section must match `COPY`
- Other locales: [`messages/fr.json`](../messages/fr.json), [`messages/es.json`](../messages/es.json), [`messages/zh.json`](../messages/zh.json), [`messages/ru.json`](../messages/ru.json), [`messages/pl.json`](../messages/pl.json), [`messages/el.json`](../messages/el.json)
- Host-only strings: top-level keys in each `messages/*.json` (for example `lobby.eyebrow`, `hint.playDesktop`, `music.credit`)
- Music credit uses `{title}` and `{artist}`. Fair-shuffle copy uses `{hash}`. Keep those placeholders in every locale.
- Procedural omens: Olympus helpers under `src/`, not always mirrored in every catalog

## Rules

- Keep em dashes out of code and all seven catalogs
- Every locale must expose the same keys as English
- Placeholders such as `{seat}`, `{url}`, and `{code}` must match in every locale
- Do not leave empty strings in catalogs
- User-facing lobby and HUD strings belong in `COPY` / catalogs, not hardcoded in `src/main.ts`

## Checklist for a new `COPY` string

1. Add the English line to `COPY` in `engine/src/copy/index.ts`
2. Add the same key under `copy` in `messages/en.json`
3. Translate the key in `fr`, `es`, `zh`, `ru`, `pl`, and `el`
4. If the string is shown through `t("copy....")`, wire it in the host
5. Run:

```bash
npm test
```

`src/i18n/__tests__/catalogs.test.ts` checks English alignment, key parity, placeholders, and non-empty values.

## Checklist for host-only copy

Some strings live outside `COPY` (meta tags, compact hints, music labels). When you touch them:

1. Update English in `messages/en.json`
2. Update the other six locales with the same key path
3. Run `npm test`

## Spot checks in the browser

After lobby or HUD copy changes:

1. `npm run dev` and open the lobby
2. Switch to Greek and one non-Latin locale (for example Chinese)
3. Confirm the changed line renders and does not clip the overlay
4. For LAN strings, also check the waiting room and invite fields

## Greek temenos wording

Sanctuary strings use temenos language in Greek. If you change `copy.lobby.leaveSanctuary` or `copy.lobby.enterSanctuary`, read `src/__tests__/sanctuary.test.ts` and keep Greek aligned with the intended temenos terms.

## Removing copy

1. Remove from `COPY` and all seven catalogs together
2. Remove host references and tests that assert the old line
3. Run `npm test` and `npm run build`