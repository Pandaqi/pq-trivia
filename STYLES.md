# Styles

Paper, not an app. Warm ink, one accent, quiet chrome.

Two layers and nothing else:

1. **Tokens.** One block in `src/themes/paper.base.css`, on `:root`.
2. **Pieces.** Small building blocks: label, note, card, row, stack, list,
   table. A component says what makes it different. It never respells a piece.

Change the tokens and the whole theme follows. That is the point.

## Tokens

Everything below lives in `src/themes/paper.base.css`. A component uses these
names and invents none of its own.

### Type

| Token                | Value                                    | Use                             |
| -------------------- | ---------------------------------------- | ------------------------------- |
| `--pq-font-heading`  | Figtree, Segoe UI, system-ui, sans-serif | Titles, section headings        |
| `--pq-font-body`     | Figtree, Segoe UI, system-ui, sans-serif | Everything you read             |
| `--pq-font-label`    | Figtree, Segoe UI, system-ui, sans-serif | Kickers, labels, keys           |
| `--pq-font-mono`     | ui-monospace, Cascadia Mono, Consolas    | Code, seeds, questions on paper |
| `--pq-text-xs`       | clamp(0.68rem, 0.66rem + 0.1vw, 0.78rem) | Small caps labels, footnotes    |
| `--pq-text-sm`       | clamp(0.85rem, 0.83rem + 0.1vw, 0.95rem) | Notes, hints, buttons           |
| `--pq-text-md`       | clamp(1rem, 0.97rem + 0.15vw, 1.08rem)   | Body text                       |
| `--pq-text-lg`       | 1.35rem                                  | Panel titles                    |
| `--pq-title-size`    | clamp(1.9rem, 4.6vw, 3.5rem)             | Question and screen titles      |
| `--pq-answer-size`   | clamp(1.05rem, 1.9vw, 1.55rem)           | Answer cards                    |
| `--pq-max-text`      | 46ch                                     | A quiet paragraph under a title |
| `--pq-max-slide`     | 56rem                                    | The slide's working width       |

Type sizes are clamps, so text needs no breakpoint. The measure tokens are
fixed on purpose: `--pq-max-text` and `--pq-max-slide` are line-length limits,
not type, and the panel title sits at a fixed `--pq-text-lg`.

### Colour

Light and dark are one palette, paired with `light-dark()`. The switch on
`<html>` only sets `color-scheme`.

| Token             | Light     | Dark      | Use                              |
| ----------------- | --------- | --------- | -------------------------------- |
| `--pq-ink`        | `#24211f` | `#f5f1ea` | Text                             |
| `--pq-muted`      | `#5f5952` | `#b7b0a6` | Notes, hints, secondary text     |
| `--pq-paper`      | `#f7f4ef` | `#1c1a18` | The desk                         |
| `--pq-paper-deep` | `#ede8e0` | `#141210` | A block that sits a shade deeper |
| `--pq-slide`      | `#fffefa` | `#24211e` | The sheet, cards, fields         |
| `--pq-pop`        | `#ffffff` | `#37322d` | Anything that floats             |
| `--pq-line`       | `#d9d2c7` | `#47413a` | Quiet borders                    |
| `--pq-line-strong`| `#b6aca0` | `#675f55` | Borders you must see             |
| `--pq-strip`      | `#24211f` | `#121110` | The meta strip                   |
| `--pq-strip-ink`  | `#fbf8f2` | `#f5f1ea` | Text on the strip                |
| `--pq-veil`       | 45% black | 60% black | Behind a dialog                  |
| `--pq-accent`     | `#a8431f` | `#f2a982` | The one warm colour              |
| `--pq-accent-ink` | `#fffaf5` | `#241a15` | Text on the accent               |
| `--pq-honey`      | `#f4b942` | `#f4b942` | Points, celebration              |
| `--pq-honey-soft` | `#fbe6bd` | `#46381d` | Label chips                      |
| `--pq-fern`       | `#5d7a4d` | `#a7c38c` | Second colour, progress          |
| `--pq-fern-soft`  | `#dfe8d2` | `#2e3927` | Quiet green surface              |
| `--pq-berry`      | `#a8506a` | `#e7a2b3` | Problems, a third voice          |
| `--pq-right`      | `#3a7449` | `#8ec6a1` | Correct                          |
| `--pq-wrong`      | `#a63a34` | `#eaa096` | Wrong, errors                    |
| `--pq-warn`       | `#8a5a12` | `#e9c47a` | A warning that is not an error   |
| `--pq-code-bg`    | `#201e1c` | `#201e1c` | Code blocks, always dark         |
| `--pq-code-ink`   | `#f6f1e6` | `#f6f1e6` | Code text                        |
| `--pq-scan`       | `#ffffff` | `#ffffff` | The QR scan line                 |

`--pq-confetti-1` … `--pq-confetti-5` are aliases: honey, accent, fern, berry,
right. A theme repaints the confetti without touching code.

High contrast is the same set, replaced under
`:root[data-pq-mode="high-contrast"]` in the same file. That is the only other
palette. `themes/high-contrast.css` is generated from it; do not add colours
there.

### Space

| Token         | Value                              | Use                            |
| ------------- | ---------------------------------- | ------------------------------ |
| `--pq-gap-sm` | 0.4rem                             | Inside a line, keycaps         |
| `--pq-gap`    | 0.75rem                            | Between rows, the default      |
| `--pq-gap-lg` | 1.15rem                            | Between groups, around a card  |
| `--pq-space`  | clamp(0.9rem, 2.6vw, 2.25rem)      | Screen padding, big separation |
| `--pq-tap`    | 2.75rem                            | The smallest pressable thing   |
| `--pq-bar`    | 0.35rem                            | Progress bars                  |

### Shape

| Token              | Value                              | Use                          |
| ------------------ | ---------------------------------- | ---------------------------- |
| `--pq-r-sm`        | 0.4rem                             | Keys, small marks            |
| `--pq-r-md`        | 0.75rem                            | Cards, fields, notes         |
| `--pq-r-organic`   | 1.15rem 0.85rem 1.3rem 0.9rem      | A sheet with a hand-cut edge |
| `--pq-r-pill`      | 999rem                             | Buttons, chips, badges       |
| `--pq-line-w`      | 1px                                | Border width; high contrast sets 2px |
| `--pq-border`      | `var(--pq-line-w) solid var(--pq-line)`        | Quiet border    |
| `--pq-border-strong`| 1.5px solid `var(--pq-line-strong)`           | Visible border  |
| `--pq-rule-dot`    | `var(--pq-line-w) dotted var(--pq-line-strong)` | Section rule   |
| `--pq-focus`       | 3px solid `var(--pq-accent)`       | Focus ring                   |
| `--pq-shadow-1`    | two soft shadows                   | A card on the desk           |
| `--pq-shadow-2`    | one larger shadow                  | A panel that floats          |

### Theme hooks

These are filled by a theme folder, a question, or the player. Components may
use them. Nothing else may invent them.

`--pq-theme-image`, `--pq-theme-fade`, `--pq-heading-weight`, `--pq-scheme-bg`,
`--pq-scheme-text`, `--pq-scheme-light`, `--pq-scheme-dark`,
`--pq-round-accent`, `--pq-round-shade`, `--pq-team`, `--pq-team-ink`,
`--pq-surface`, `--pq-arrow`, `--pq-confetti-*`, `--pq-burst-*`.

## The pieces

| Piece            | Classes                                                              |
| ---------------- | -------------------------------------------------------------------- |
| Small caps label | `.pq-kicker`, `.pq-field-label`, `.pq-meta-strip`, `.pq-band`        |
| Note             | `.pq-description`, `.pq-type-hint`, `.pq-settings-note`, `.pq-keys`  |
| Card             | `.pq-answer`, `.pq-input`, `.pq-review-card`, `.pq-settings`         |
| Row              | `.pq-toolbar`, `.pq-settings-row`, `.pq-filters`, `.pq-insert`       |
| Stack            | `.pq-answers`, `.pq-sort`, `.pq-review`, `.pq-settings-stack`        |
| Table            | `.pq-table`, `.pq-review-parts`, `.pq-media-table`                   |
| Centre           | `.pq-center`                                                         |
| Action           | `button`, `.pq-primary`                                              |
| Foldable section | `.pq-settings-section` + `summary` + `.pq-settings-stack`            |

The selectors live in one grouped rule each, at the top of
`paper.base.css`. Add a class to the right group before you write one more
rule for it.

## Rules

1. **Tokens only.** No raw colour outside the token block, except where the
   colour must not follow the theme: the audit banner (readable in any theme),
   the syntax-highlight colours (content, not chrome), the microphone's
   recording red, and decoration that is light or shade on purpose (the
   celebration flash, the marker rings, the spotlight mask).
2. **Type from the scale.** No new `clamp()`, no `px` font sizes. Print uses
   `pt`.
3. **Space from the scale.** No invented margins. If you need a new step three
   times, it is a token.
4. **Radius from the set.** A pill is `var(--pq-r-pill)`, never `999px`.
5. **Borders through tokens.** High contrast thickens `--pq-line-w`; a raw `1px`
   would ignore it.
6. **Focus is never removed.** `var(--pq-focus)` with a 2–3px offset.
7. **Pressable means 2.75rem.** `min-height: var(--pq-tap)` on anything a
   finger must hit.
8. **Motion is transform and opacity.** 220ms, `ease-out`, under 300ms. Nothing
   else. `prefers-reduced-motion` turns it off.
9. **One palette per mode.** `light-dark()` in the token block. No
   `@media (prefers-color-scheme)` block that repeats colours.
10. **Namespaced and quiet.** Every class starts with `pq-`. State goes in
    `data-pq-*`. Use `:where()` for resets so a component class can win without
    `!important`.
11. **Breakpoints are a last resort.** `clamp()` and `auto-fit` first. The ones
    that exist are 30rem (the key map) and the 60rem answer columns, plus the
    capability queries `pointer: coarse`, `forced-colors`, `print`,
    `orientation: portrait` and `prefers-reduced-motion`.
12. **Contrast holds.** 4.5:1 for text, 3:1 for large text and focus rings.
13. **Print is black on white.** No shadows, `pt` sizes, borders from tokens.
    The sheet is a different medium, not a screenshot.

## What it should feel like

- Calm paper. One accent doing the pointing.
- Borders are thin and warm, never grey boxes.
- Sentence case. Small caps only for labels.
- Space does the grouping. A border inside a border is a box to step over
  twice.
- The quiz owns the screen. Chrome stays small and out of the way.
- A screenshot test: if it looks like a dashboard, it is wrong.

## Adding a component

1. Pick the piece it is: label, note, card, row, stack, list, table.
2. Add your class to that grouped rule. Say only what is different.
3. Use existing tokens. A new token needs three uses and one meaning.
4. Check light, dark, high contrast. Check 200% text. Check print if it prints.
5. Add the state as `data-pq-*`, not as another class.

## Where it lives

| File                     | What it holds                                   |
| ------------------------ | ----------------------------------------------- |
| `paper.base.css`         | Tokens, vocabulary, shell, headings             |
| `paper.answers.css`      | Answer surfaces and fields                      |
| `paper.controls.css`     | Buttons, notes, settings, panels, utilities     |
| `paper.interactive.css`  | Timer, sort, match, results, motion, widgets    |
| `paper.live.css`         | Live rooms                                      |
| `print.pages.css`        | Cover, round pages, sheets                      |
| `print.questions.css`    | One question per page                           |
| `print.forms.css`        | Answer forms and grade tables                   |
| `high-contrast.css`      | Extra contrast rules; the palette is generated  |
| `large-print.css`        | Optional bigger type                            |

`bun run build` joins the paper parts into `themes/paper.css` and the print
parts into `themes/print.css`. Edit the parts, never the built files.
