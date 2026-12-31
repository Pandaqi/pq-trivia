# Offline

A quiz should work with no internet at all. This page shows how to put one on a
USB stick, a laptop or a school computer before you leave.

A pub with bad Wi-Fi is the normal case, not the edge case.

## The bundle

`export` comes with the project. If `bun` is not set up yet,
[Install](../appendix/install) has the one-time steps.

```bash
bun run src/cli/index.ts export my-quiz.quiz --zip
```

It needs Chrome or Edge on the computer, for the pictures and the PDFs. It uses
it headless, in a throwaway profile. Elsewhere? Set `PQ_BROWSER` to the program.

You get a folder named after the quiz's `id`:

| File | What it is |
| --- | --- |
| `index.html` | The page. Double click, no network. |
| `pq-trivia.js`, `pq-qr.min.js` | The player, and the QR encoder for live rooms. |
| `bundle.json` | Id, title, version, languages and every file. |
| `source/` | The quiz and its media. |
| `theme/` | The stylesheets, and the quiz's own theme. |
| `assets/` | Thumbnail, banner and three shots. |
| `print/<language>/` | The quiz, the answers and the answer form. A4; add `--letter` for US Letter too. |

| Flag | Does |
| --- | --- |
| `--zip` | Also makes `<id>.zip`. |
| `--site` | Leaves out the player and the PDFs. A site has its own. |
| `--out <dir>` | Puts the folder there. |
| `--seed <text>` | Sets the order. Same quiz and seed, same bundle. |
| `--json` | One JSON answer. |

Same bundle means: on the same computer, with the same browser version.

`preview` makes the same page without pictures or PDFs. No browser needed.

## `file://`

Browsers block `fetch` on `file://`. The player says so instead of failing
mysteriously. Your options:

1. Use a bundle (its `index.html` holds the text).
2. Inline the quiz text in the page.
3. Serve the folder locally: `bun run preview`.

## Hosted, then offline

Load `browser.js` and use the cache:

```js
import { createQuiz } from "./player.js";
import { loadQuizSourceCached } from "./browser.js";

const quiz = createQuiz();
await loadQuizSourceCached(quiz, "quiz/manifest.json");
```

The IndexedDB cache stores fetched text with an ETag. It serves the cached copy
first and revalidates behind it. Quota full? It drops the oldest half and tries
again. Private window? It keeps a small memory cache and moves on.

## Manifests

```json
{
  "version": 3,
  "files": [
    { "path": "questions.en.quiz", "language": "en" },
    { "path": "questions.nl.quiz", "language": "nl" }
  ],
  "build": { "hash": "sha256-…" }
}
```

One manifest means no name guessing and no `HEAD` probing. Without one, a single
`.quiz` file is fetched by its exact URL.

## Media in a bundle

Local media are copied into `source/`, where the quiz expects them. A file that
is missing, or outside the quiz folder, stops the export.

Absolute URLs are left alone: they belong to somebody else's network, and an
offline bundle cannot promise them.

## Signed bundles

A hash catches a corrupted file. A signature says who shipped the pack.

```bash
bun run src/cli/index.ts keygen --out keys
bun run src/cli/index.ts export quiz.quiz --key keys/pq-pack-private.pem
bun run src/cli/index.ts verify my-quiz-id
```

`export --key` writes `signature.json`: a SHA-256 per file, the Ed25519 public
key and the signature. `verify` reads the folder, rehashes every file and checks
the signature. Keep the private key off the web; the public key travels with the
bundle.

No key? The bundle still works. It just cannot prove where it came from.

## Encrypted quizzes

```bash
bun run src/cli/index.ts encrypt quiz.quiz --passphrase "the usual one"
```

The file is AES-GCM. Loading it needs `answersKey`:

```ts
import { Quiz, browserAnswerKey } from "@pandaqi/pq-trivia";

const quiz = new Quiz({
  load: { type: "encrypted", data: locked },
  config: { answersKey: browserAnswerKey },
});

if (quiz.locked()) {
  await quiz.unlock(passphrase);
}
```

`browserAnswerKey` is the key object itself. Pass it once; `quiz.unlock` takes the
passphrase.

There is no recovery. Lose the passphrase and the file stays locked.
