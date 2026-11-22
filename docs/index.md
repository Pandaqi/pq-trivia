---
layout: home

hero:
  name: PQ-Trivia
  text: A quiz is a text file
  tagline: Write plain text. Play, print or grade it.
  actions:
    - theme: brand
      text: Five-minute quiz
      link: /getting-started/quick-start
    - theme: alt
      text: Trivia Syntax
      link: /syntax/overview
---

## What it is

Write questions in a file you can email. Open a page. Play.

![A choice question in the paper theme.](/screenshots/03-question.png)

- Rounds, hints, timers, explanations, media, scoring.
- Interactive play with real grading and a results page.
- Print a handout, an answer sheet and a grade table.
- Works from a folder on a USB stick. No account, no backend.
- Phones can join a live room. Separate bundle, off by default.

## One seed, one quiz

A quiz with a seed always plays the same way: same rounds, same question order,
same answer order. Print and export use that same plan, so the paper you hand
out matches the screen. Answer order comes from the question itself, not the
seed, so the letter boxes on a printed form line up with the quiz whenever you
print it.

## Live, from the same page

Press **Go live** on the start screen for the room code and QR. A phone opens
the same page and presses **Join live**, or scans the QR and lands in the room.

|                                                       |                                                     |
| ----------------------------------------------------- | --------------------------------------------------- |
| ![Live host lobby](/screenshots/05-live.png)           | ![Join a live quiz](/screenshots/02-join.png)        |
| The host.                                             | The player.                                         |

## Where to start

| You want to                 | Read                                                     |
| --------------------------- | -------------------------------------------------------- |
| Make a quiz this afternoon  | [Five-minute quiz](getting-started/quick-start.html)     |
| Know what an attribute does | [Reference](syntax/reference.html)                       |
| Put it in your own app      | [createQuiz](api/create-quiz.html)                       |
| Bring phones into the room  | [Multiplayer](guides/multiplayer.html)                   |
| Print or export             | [Exporting](guides/exporting.html)                       |
| Write quizzes in the page   | [The wizard](guides/wizard.html)                         |
| Move off V2                 | [Migrating](getting-started/migrating-from-v2.html)      |

## A little history

V2 sold quizzes at [The Wayward Melody](https://thewaywardmelody.com). V3 keeps
the same text and rebuilds the engine: parse, plan, play and grade without a
DOM. Old files still work.
