# Changelog

## Unreleased

- A quiz saved as UTF-16 (what `>` in Windows PowerShell writes) is read, not reported as empty. `format` saves it as UTF-8.
- An old Windows (ANSI) file keeps its accented letters instead of turning them into `�`.

## 5.4.0

- `.md`, `.markdown`, `.txt` and `.text` files work again in the commands, in folders, in the file pickers and when loading by address.
- `export` shrinks any picture over 1920 pixels, so large photos no longer freeze the computer.
- `export` prints A4 only. `--letter` adds US Letter.
- A picture or sound on a round screen is now part of the export.
- Answers are large again, for projectors and paper: about 40 px on a wide screen, 16 pt in print.
- Choices are shuffled by default, the same way every time. `answers-order => keep` holds your order.

- The answer sheet and answer form are the sold design again: number, answer or letters, points. The question pages print landscape in the quiz theme. The longer layouts stay as the `grade` and `form-full` print variants and "Print answers".
- Paper respects `?` and `!`: question sheets, forms, media sheets, answer sheets, the printable HTML and phones. Questions, answers, pictures and hints.
- A long question heading shrinks with its column and the window, so the answers stay in view.
- `question-limit`: stop after that many questions.

## 5.3.1

`?` and `!` work again on pictures, clips and comments.

- `media => !poster.webp` shows only once the answer is up, `?poster.webp` only before.
- The same for `comment =>`. Before, both showed while the question was still open.
- `Show answer` no longer traps you. Next moves on, also when you never answered.
- A quiz given as `filenames` with full addresses looks for its media next to those files. A translated page no longer loses every picture.

## 5.3.0

A player that fits in somebody's page.

- A sound is a Listen button that turns into Stop, instead of the browser's audio bar. One clip at a time.
- While a quiz file is on its way the player says it is loading, not that there is no quiz.

## 5.2.0

Quizzes wear the shared theme.

- `seamless => yes` (or `<pq-trivia seamless>`) drops frame and background. The player can switch it in Settings.
- `progress-bar => no` turns off the progress bar of a page that draws one. Also a switch in Settings.
- The text size buttons now reach every text, headings and round strip included.

- A theme is a `.theme` file, the same one other tools read. `theme.trivia-theme` is gone.
- Three colours make a complete theme. `extends`, moods, backgrounds, icons and sounds too.
- `## quiz` picks looks for the card, title, answer and picture.
- A question asks for `mood => night`. `color-scheme` is gone.
- `mount` takes `focusScreens: false`, for a player beside an editor.
- A site can dress Paper with `--theme-*` variables.
- `validate` names wrong words, missing theme files and weak contrast, with file and line.
- `parseThemeSettings` and `backgroundFor` left the player's exports.

## 5.1.0

The screens speak to people.

- The start offers `Play`, `Play together` and `Read the answers`. `Play` answers in the player.
- The engine name, the seed and the file picker left the start screen. They are in Settings.
- A played quiz ends on `See results`.
- The text size buttons show `A−` and `A+`.
- No clock while nothing has passed.
- `Enter` on a focused button presses it instead of playing media.
- The next picture is warmed from the quiz folder, so a translated page asks for no missing file.
- A theme stylesheet only styles its own quiz. So do the player's own page rules.
- Printed answers show no raw `**`. The cover has the maker, not the engine.
- Product pictures leave out the buttons for hosts.

## 5.0.1

- A key pressed in a menu or window of the page around the quiz no longer reaches the quiz. Escape in the site's menu used to end it. Arrows still work after a click in the header.

## 5.0.0

Breaking. The page and the player are one now.

- New attributes and `mount` options: `display`, `motion`, `sound`, and `lang` that changes in place.
- New `update(settings)`, `settings`, `place()` and `resume()`, on `mount` and on the element.
- A change keeps your question, answers, score and clock. So does `setLanguage`.
- What the page passes is not offered again in Settings.
- `ui-language` is gone, use `lang`.
- `data-pq-mode` on `<html>` and the `pq-theme-mode` key are gone. The player colours its own box, with `data-pq-display`.
- `nl-NL` finds the `nl` quiz.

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
