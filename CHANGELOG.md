# Changelog

## 4.0.0

Breaking. Quizzes are written in Wayward Syntax now, the format all these tools share.

- Files end in `.quiz`. `.trivia` still works as an extension, but the text must be the new form.
- Convert old files with `bun run tools/convert/cli.ts my-quiz.trivia` in the repo. The player no longer reads the old form, and `migrate` is gone.
- The element is `<pq-trivia>`. `language-default` became `lang`.
- New `mount(element, options)` with the events `ready`, `start`, `progress`, `finish` and `error`.
- New `describe(text)` in `./core`, and `./global` and `./schema`.
- New commands `new`, `check`, `preview` and `export`. `export` makes the bundle: a page that opens offline, `bundle.json`, source, theme, pictures and PDFs. It needs Chrome or Edge.
- `pack` is gone, `export` took over. Its service worker and "new version" bar went with it.
- Settings have plain kebab names, such as `default-points` and `shuffle-questions`.
- A cloze question counts every accepted answer (`also-accept`) as right.
- `createQuiz` takes a `clock`.
- The old version 2 code is gone: `src/v2/` and the frozen `dist/v2/`. Git history keeps it. Old files still convert with `tools/convert/cli.ts --v2`.
