# PQ Trivia

![Example screenshot of a quiz.](pq-trivia-header.webp)

[![CI](https://github.com/Pandaqi/pq-trivia/actions/workflows/ci.yml/badge.svg)](https://github.com/Pandaqi/pq-trivia/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/@pandaqi/pq-trivia?color=6f4b98)](https://www.npmjs.com/package/@pandaqi/pq-trivia)
[![License: MIT](https://img.shields.io/badge/license-MIT-6f4b98)](LICENSE)
[![Docs](https://img.shields.io/badge/docs-pandaqi.github.io-6f4b98)](https://pandaqi.github.io/pq-trivia/)

Write a quiz as plain text. Play it in a browser, print it, or grade it.

- A quiz is a text file you can email.
- No account, no backend, no build step.
- For pub quizzes and classrooms.

V3 adds a visual editor and live rooms where phones join by code. V2 files still
parse.

![Start screen with Go live and Join live.](docs/public/screenshots/01-start.png)

## Start with two files

Download two files from the [latest release](https://github.com/Pandaqi/pq-trivia/releases/latest):

- [`pq-trivia.min.js`](https://github.com/Pandaqi/pq-trivia/releases/latest/download/pq-trivia.min.js) — the one-file bundle.
- [`index.html`](https://github.com/Pandaqi/pq-trivia/releases/latest/download/index.html) — an empty starter page.

Put them in one folder and open `index.html`. The page loads, says the quiz is
empty, and offers **Insert a quiz file**. Pick a `.quiz` file, or write the
quiz into the page. That is a quiz.

The same `index.html` sits in `dist/v3/` after `bun run build`, ready to copy.
Prefer a package? `bun add @pandaqi/pq-trivia`.

**Hosting it?** Put only what you need on the server, and use the element:

```html
<link rel="stylesheet" href="themes/paper.css" />
<script type="module" src="player.js"></script>

<pq-trivia src="my-quiz.quiz" seed="quiz-night"></pq-trivia>
```

Those two files are `dist/v3/player.js` and `dist/v3/themes/paper.css` after a
local `bun run build`. Copy them next to the page. From the package, the same
doors are `@pandaqi/pq-trivia` and `@pandaqi/pq-trivia/themes/paper.css`.

## Screenshots

|                                                              |                                                         |
| ------------------------------------------------------------ | ------------------------------------------------------- |
| ![A choice question](docs/public/screenshots/03-question.png) | ![A sort question](docs/public/screenshots/04-types.png) |
| A choice question, with points, confidence and a keyboard path. | Sorting: drag, or use the arrow keys.                  |

The starter page is one script tag. It opens on an empty quiz, ready for a file:

![The starter page](docs/public/screenshots/07-template.png)

Live mode is in the same file. Press **Go live** for the room and the QR, or
**Join live** on a phone to type the code:

|                                                       |                                                     |
| ----------------------------------------------------- | --------------------------------------------------- |
| ![Live host lobby](docs/public/screenshots/05-live.png) | ![Join a live quiz](docs/public/screenshots/02-join.png) |
| The host: room code, QR, roster, reveal mode.          | A player: a code, a name, and in.                    |

The wizard edits the same plain text with slides, forms and a live preview:

![The wizard](docs/public/screenshots/06-wizard.png)

## Features

|               |                                                                                                                    |
| ------------- | ------------------------------------------------------------------------------------------------------------------ |
| **Play**      | Interactive, graded, results, review, resume. Keyboard first.                                                      |
| **Print**     | Whole quiz, answer sheet, answer form, grade table, flash cards. Same order as the screen.                         |
| **Types**     | Open, choice, list, range, estimate, sort, rank, match, cloze, matrix, parts, classification, diagram, hotspot, odd one out. |
| **Languages** | One file per language, shared IDs or order, eight UI languages.                                                    |
| **Looks**     | Paper theme, theme folders, fonts, backgrounds, tokens, animation.                                                 |
| **Offline**   | One folder on a USB stick. `file://` with no network.                                                              |
| **Live**      | Host and players use the same page. Phones join by code or QR.                                                     |
| **Exports**   | Embedded JSON, standalone HTML, GIFT, QTI, CSV.                                                                    |
| **Tools**     | New, check, preview, format, pack, encrypt, grade. Bun only.                                                      |
| **Author**    | The wizard: slides, forms, Wayward Syntax and a preview in one page.                                                |

Print and every export read the same plan as the player. Give the quiz the same
seed and the paper stays in step with the screen: same rounds, same questions,
same answer order.

## Install

From npm:

```bash
bun add @pandaqi/pq-trivia
```

```ts
import { createQuiz } from "@pandaqi/pq-trivia";
import "@pandaqi/pq-trivia/themes/paper.css";
```

Or build this repo:

```bash
bun install
bun run build
```

A build writes everything to `dist/v3/`; copy from there. `bun run build
--languages nl` ships one interface language. `bun run build:editor` adds the
wizard. Types land in `dist/types/`. Neither folder is in git: the release
assets and the npm tarball carry the built files. The starter `index.html` is
the exception: it is tracked, and every build copies it into `dist/v3/`.

The [install guide](docs/appendix/install.md) has the three paths: one script
tag, an ES module, or a package.

## Documentation

- [Five-minute quiz](docs/getting-started/quick-start.md)
- [Wayward Syntax](docs/agent-guide.md), the [longer guide](docs/syntax/overview.md) and the [attribute reference](docs/syntax/reference.md)
- [API](docs/appendix/api/create-quiz.md)
- [Multiplayer](docs/guides/multiplayer.md)
- [Offline](docs/guides/offline.md)
- [When something goes wrong](docs/guides/troubleshooting.md)
- [Builds and languages](docs/appendix/builds.md)
- [Migrating from V2](docs/appendix/migrating-from-v2.md)

The docs are a VitePress site: `bun run docs:dev`. They follow
[STYLE.md](docs/STYLE.md): practical first, technical detail in the appendix.

## Demos and older versions

Runnable demos live in `examples/feature-demos/`: `index.html` links them all.
`examples/quick-start-template/` is the smallest folder that works.

| Folder                            | What                                                     |
| --------------------------------- | -------------------------------------------------------- |
| `dist/v3/`                        | Current. Built by `bun run build`, not in git.           |
| [`dist/v2/`](dist/v2/)            | Frozen V2. `pq-trivia.min.js`, 108 KB. Works, unchanged. |
| [`dist/v1-final/`](dist/v1-final/) | Older still.                                            |

V2 files parse unchanged. See [migrating from V2](docs/appendix/migrating-from-v2.md).

## Working on it

```bash
bun run check     # types
bun run lint      # layers and hygiene
bun test          # about ten seconds
bun run build
bun run size      # budgets
bun run bench     # 10k questions
bun run release:dry
```

Read `docs/` before changing anything. Read `CODING-STYLE.md` too.

## Built with

Preact for the renderer. Trystero, bundled into the live build. VitePress for
the docs.

## License

MIT. See [LICENSE](LICENSE).
