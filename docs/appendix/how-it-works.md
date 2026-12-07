# How it works

## What happens when the page opens

The page loads `pq-trivia.min.js`, which parses the quiz text into questions,
rounds and settings. That becomes a **plan**: the fixed order of rounds,
questions, answers and media for this seed. The player draws one slide at a time
and grades what people answer. Print and export read the same plan.

The core (parse, plan, play, grade) runs without a DOM. The renderer is a thin
Preact layer on top, which is why the same quiz can run in a browser, a worker or
a test.

## One seed, one quiz

A quiz with a seed always plays the same way: same rounds, same question order,
same answer order. Print and export use that same plan, so the paper you hand out
matches the screen. Answer order comes from the question itself, not the seed, so
the letter boxes on a printed form line up with the quiz whenever you print it.

## The stack

| Piece            | What it does                                         |
| ---------------- | ---------------------------------------------------- |
| Preact           | The renderer                                         |
| Trystero         | Live rooms between real devices, bundled in the live build |
| `uqr`            | The join QR, loaded only when a lobby draws one      |
| VitePress        | This documentation site                              |

No backend, no accounts, no telemetry. Runtime dependencies are Preact, optional
Trystero and `uqr`. Everything else is a build tool.

## What a build produces

`bun run build` writes `dist/v3/`:

| File             | Use                                                    |
| ---------------- | ------------------------------------------------------ |
| `pq-trivia.min.js` | One script tag. Theme, print and live code inside.   |
| `index.html`     | The empty starter page.                                |
| `player.js`      | ES module: core plus the Preact player.                 |
| `core.js`        | Parser, model, plan, session, grading. No DOM.          |
| `multiplayer.js` | Live rooms over BroadcastChannel or Trystero.           |
| `themes/`        | Paper, print, high contrast and large print.            |

The wizard is a separate bundle: `bun run build --editor`. The full list is on
the [install](install) page and the flags are in [builds](builds).

## A little history

V2 sold quizzes at [The Wayward Melody](https://thewaywardmelody.com). V3 keeps
the same text and rebuilds the engine: parse, plan, play and grade without a DOM.
Old files still work, and `dist/v2/` still ships. The differences are in
[migrating from V2](migrating-from-v2).
