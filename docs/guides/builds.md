# Builds

The normal build carries every language in `src/i18n/locales/`.

```bash
bun run build
```

Most hosts need one language. A filtered build leaves the others out: no
strings, no code.

```bash
bun run build --languages nl
bun run build --languages nl,en
bun run build --languages pt-br
bun run build --languages none
```

- `--languages <code>` ships only that language's interface strings.
- `--languages <code>,<code>` ships several. Order does not matter.
- `--languages none` (or `--no-languages`) ships no strings. Every label shows
  its key (`next`, `play`, `settings`) until the host fills them with
  `translations`.

The codes are the file names in `src/i18n/locales/`: `de`, `en`, `es`, `fr`,
`it`, `nl`, `pl` and `pt-br`. A dash is fine in a code, and in the flag.

Filtered builds write the same files as a normal build. Run the one you want
last. `bun run size` measures what is actually in `dist/v3`.

## The starter page

Every build copies `templates/index.html` to `dist/v3/index.html`. It is one
script tag pointing at `pq-trivia.min.js` beside it, with no quiz inside. The
page opens on an empty start screen: insert a quiz file, or write the quiz in
the page. Two files, one folder. The release workflow attaches the same page to
the GitHub release, so a download is ready to open. Unlike the rest of
`dist/v3`, this one file is tracked in git.

## The wizard bundle

The wizard has its own entry and its own flag.

```bash
bun run build --editor
# or
bun run build:editor
```

That writes `dist/v3/editor.js` beside everything else, with its own size
budget. Every other build leaves it out and removes an old copy.

## Add a language

One file in `src/i18n/locales/`, named after its code.

```ts
// src/i18n/locales/sv.ts
import type { TranslationTable } from "../types";

export const svBase: TranslationTable = { next: "Nästa" };
```

Then add it to `src/i18n/locales/index.ts` and the `*Locales.ts` registries in
`src/i18n/`. The index is for the default build and for type checking. A
filtered build gets a generated registry with only the languages you asked for.

Copy the keys from a complete language file. Missing keys are not filled in from
another language: the host sees the key and knows what to translate. That is on
purpose. Every language is equal, not a fallback.

## Content versus interface

Filtering changes the **interface** language. Quiz content still comes from the
`.trivia` files. A filtered build still plays a quiz written in any language;
the buttons use the build's language, the questions are whatever the file says.
