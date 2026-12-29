# Five-minute quiz

You need a browser and a folder. No install, no account, and no internet while
you play.

## 1. Download two files

Open the [latest release](https://github.com/Pandaqi/pq-trivia/releases/latest) and
download:

- `pq-trivia.min.js` (the player)
- `index.html` (an empty page)

## 2. Put them in one folder

Make a new folder on your Desktop. Call it `quiz-night`. Move both files into it.
They must stay together.

## 3. Open the page

Double-click `index.html`. Your browser opens a page that says "Quiz is empty."
and offers **Insert a quiz file**.

![The starter page: an empty quiz, waiting for a file](/screenshots/07-template.png)

## 4. Make a quiz file

Open Notepad on Windows, or TextEdit on a Mac. Copy this:

```txt
# Friday Night

### Which superhero is called the Man of Steel?
answers => Superman | Batman | Spider-Man
correct => Superman

### In which year did the Berlin Wall fall?
answers => 1989

## Music

### Which band wrote "Bohemian Rhapsody"?
answers => Queen
```

Save it in the same folder, as `my-quiz.quiz`.

- **Windows:** choose "All files" in the Save as type box. Otherwise Notepad
  makes `my-quiz.quiz.txt`, which is a different file.
- **Mac:** choose Format, then Make Plain Text, before saving.
- **No Word.** It adds hidden formatting. Any plain text editor is fine.

## 5. Play it

Go back to the browser and press **Insert a quiz file**. Pick `my-quiz.quiz`.
The start screen fills in. Press **Play the questions!**.

![The start screen with a quiz loaded](/screenshots/01-start.png)

Arrow keys move between questions. `r` shows the answer. `h` shows a hint.

## 6. Print it

Open **Settings** and find the **Print** section. Choose **Print questions**, or
**Print answer form** if you want the blank sheet people write on. **Print
answer sheet** holds only the answers: per question its number, the right letter or answer, and the points.

`Ctrl+P` (or `Cmd+P`) prints the whole quiz, not just the question on screen.
Choose "Save as PDF" in the print dialog and you have a file to email.

## What just happened

The quiz is text. The page is a small program that reads the text and draws the
questions. Nothing was uploaded and nothing was installed. The folder you made
is the whole quiz: copy it to a USB stick and it still works.

## If it did not work

- **"Quiz is empty" stays on screen.** The file had no `###` question the page
  could read. Settings use `=>`, not `->`.
- **The page is blank.** `pq-trivia.min.js` is not next to `index.html`, or it
  was renamed.
- **Notepad saved `my-quiz.quiz.txt`.** Rename it, or save again with "All
  files" selected.

More in [when something goes wrong](../guides/troubleshooting).

## Next

- [Trivia Syntax](../syntax/overview) for rounds, timers, images and every
  question type.
- [Themes](../guides/themes) to change the colours and fonts.
- [Live rooms](../guides/multiplayer) to let phones join.
- [Printing and exporting](../guides/exporting) for handouts and spreadsheets.
