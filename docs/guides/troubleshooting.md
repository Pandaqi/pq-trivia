# When something goes wrong

Most problems are one of the cases below. Work from the top: the first one is
the most common.

## The page opens but says "Quiz is empty"

The page loaded, but it did not find a question it could read.

- A question starts with `###`. A file with only rounds has no questions in it.
- Each setting is one line, written `key => value`. The arrow is `=>`.
- Settings sit directly under their heading.
- An old file (`Question => ...`) is not read. Convert it once with
  `bun run tools/convert/cli.ts my-quiz.trivia`.
- A `.txt` file is fine. The page accepts `.quiz`, `.txt` and `.json`.

## The page is blank

`pq-trivia.min.js` must sit in the same folder as the page that loads it, with
the same name. If you renamed it, open `index.html` in Notepad and change the
`src` in the script tag to match. Then reload the page.

## "Insert a quiz file" does nothing

The picker opens, you choose a file, and nothing changes. The page shows a short
message when a file cannot be read. If you see no message at all, the browser
cancelled the picker. Press the button again.

## Print is cut off or too small

Every question goes on its own print page. A very long question gets shrunk to
fit, and the page tells you when that happens. Shorten the question, or split it
in two.

Print from **Settings → Print**, not from the browser menu, when you want a
specific sheet. `Ctrl+P` prints the whole quiz.

## Phones cannot join the room

- The room code has four characters. Check it letter by letter.
- Host and players need the same page, served or opened from the same folder.
  A phone cannot open a file on your laptop.
- Phones join over the internet, even when they sit next to you. Without internet
  on the phone, join cannot work.
- The QR code needs `pq-qr.min.js` next to `pq-trivia.min.js`. Without it the
  code and the link still work, so use those.

Two tabs of one browser use a different transport that needs no network. That is
the quickest way to test a live room.

## The text is hard to read in my theme

The player measures your text colours against your backgrounds and warns under
the WCAG AA contrast line. Darken the ink or lighten the paper. If your theme
pins a light background, set `ColorScheme => light` in the theme settings,
otherwise the text can turn light while the paper stays light.

## The quiz plays, but a picture or sound is missing

Media paths are relative to the page. A file that lives next to `index.html` is
`photo.jpg`. A file inside a folder is `media/photo.jpg`. Absolute web addresses
need internet, even in an offline bundle.

## Still stuck

Check the file. It prints every problem, the line, and how to fix it:

```bash
bun run src/cli/index.ts check my-quiz.quiz
```

The [attribute reference](../syntax/reference) lists every key, and the
[install page](../appendix/install) lists every file a build produces.
