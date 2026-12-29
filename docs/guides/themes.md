# Themes

A theme changes how a quiz looks and sounds. The default is called Paper and it
is inside the player, so you only need this page when you want something else.

## Three colours

```txt
themes/forest/forest.theme
```

```txt
# Forest

## colors
paper => #eaf0e2
ink => #1c2b1e
accent => #2f6b4f
```

That is a complete theme. The other colours, dark mode and high contrast are
worked out, and stay readable.

## Point a quiz at it

In the quiz header, where `forest` is a folder under `themes/`:

```txt
theme => forest
```

Or on the page:

```html
<pq-trivia src="quiz.quiz" theme="themes/forest/"></pq-trivia>
```

- A value with a slash is a path: a folder, or a `.theme` file.
- `theme="skin.css"` links one stylesheet and nothing else.
- The attribute wins over the header.
- `subfolder-theme="looks/"` moves the root folder.
- `file://` pages cannot fetch a theme. Serve the folder, or load it from disk.

## More words

Stop wherever you like. All of these are optional.

```txt
# Jungle night
extends => ../forest/forest.theme
css => style.css

## dark
paper => #101c12

## fonts
heading => Lora :: Lora-Bold.woff2 :: bold
body => Lora :: Lora-Regular.woff2 | Lora-Italic.woff2 :: italic

## shape
corner => 4px

## art
background => leaves.svg | fern.svg
background-strength => 0.3

## icons
right => leaf.svg

## sound
right => chime.mp3
music => crickets.mp3
music-volume => 0.3

## feel
motion => none

## mood: night
paper => #0d1b34

## look
title => marker
choice => sticker

### choice
color => #8a3b12
```

| Part             | Words                                                                              |
| ---------------- | ---------------------------------------------------------------------------------- |
| `colors`, `dark` | `paper` `surface` `raised` `ink` `muted` `line` `accent` `accent-ink` `second` `good` `bad` `focus` `mark-1` to `mark-8` (confetti) |
| `fonts`          | `heading` `body` `label` `code`: `family :: file`, plus `heading-style`           |
| `shape`          | `corner` `line` `edge` `shadow` `space` `align`                                    |
| `art`            | `background` `background-strength` `pattern` `frame` `divider` `emblem` `cover`   |
| `icons`          | `right` `wrong` `hint` `time` `next` `back` `lock` `open` `settings` `sound` `play` `pause` `points` `print` |
| `sound`          | `start` `click` `right` `wrong` `open` `tick` `finish` `music` `music-volume`     |
| `feel`           | `motion` `reveal` `celebrate`                                                      |

## The ten things

A theme dresses ten things. An escape room wears the same ten, so one file fits
both.

| Thing     | In a quiz                        |
| --------- | -------------------------------- |
| `title`   | the question                     |
| `panel`   | the slide                        |
| `button`  | Next and friends                 |
| `choice`  | an answer                        |
| `field`   | a typed answer                   |
| `picture` | a picture                        |
| `tip`     | the explanation and hints        |
| `label`   | answer letters, points, kicker   |
| `bar`     | clock and score                  |
| `line`    | between question and answers     |

`choice => sticker` under `## look` picks a look. `### choice` adds `color`,
`corner`, `icon` and `size`. Words for other tools (`## map`, `## escape`) are
skipped.

## Moods

A question asks for a mood:

```txt
### Who sings at night?
mood => night
answers => An owl
```

A mood is a second set of colours and art. No theme, or no such mood, changes
nothing.

## The reader wins

- Dark, light and high contrast are the reader's and the site's choice.
- High contrast keeps fonts and icons, and drops theme colours and pictures.
- A site that sets motion or sound decides. So does the sound switch in Settings.

## Check it

```bash
bun run src/cli/index.ts validate my-quiz.quiz
```

A wrong word, a missing file or weak contrast is named with file and line. The
player also warns on screen. Turn that off with `check-contrast => false`.

## Load from disk

```html
<pq-trivia src="quiz.quiz" theme-upload></pq-trivia>
```

That puts **Insert a theme folder** on the start screen. Nothing is uploaded.
Or do it yourself:

```ts
import { themeFromFiles, setTheme } from "@pandaqi/pq-trivia/player";

setTheme(await themeFromFiles(Array.from(input.files)));
```

Changing the theme keeps the quiz where it is.

## Your own CSS

`css => style.css` under `## quiz` is for what has no word. It only styles its
own quiz. A stylesheet that selects `.pq-quiz` does not travel to other tools.
The player is built from tokens, so a few lines go far:

| Token                                    | Job             |
| ---------------------------------------- | --------------- |
| `--pq-ink`, `--pq-muted`                 | text            |
| `--pq-paper`, `--pq-slide`               | page and card   |
| `--pq-accent`, `--pq-honey`, `--pq-fern` | emphasis        |
| `--pq-font-heading`, `--pq-font-body`    | type            |
| `--pq-r-sm` … `--pq-r-lg`                | corners         |
| `--pq-space`                             | page rhythm     |

A site can dress Paper without a theme by setting `--theme-paper`,
`--theme-ink`, `--theme-accent` and friends on `:root`. Its own `--pq-*` lines
still work, and a theme on the quiz wins over both.

`code =>` JavaScript in a theme is never run.

## Celebrations

A winner gets confetti, coloured by `mark-1` to `mark-5`. Turn it off with
`celebration => false`.

## Per-question styling

`class => spotlight center` adds classes to one question. Paper ships `center`,
`dark`, `invert`, `quote` and `spotlight`, and every theme keeps them.
`background => image: fern.svg` sets one picture for one question.

## Default type

Paper bundles Figtree (SIL Open Font License, see `src/themes/fonts/`). The
older cream and serif look lives in `examples/themes/antique/`.
