/**
 * The words every tool in the family knows: `new`, `check` and `preview`.
 * With `--json` they answer `{ ok, problems, data }`. Exit 0 is good, 1 is a
 * mistake in the work and 2 is wrong use.
 */

import { mkdtemp, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
  DiagnosticSeverity,
  type Diagnostic,
} from "../core/syntax/diagnostics";
import { checkAssets } from "./assets";
import { readExpanded, type Flags } from "./lib";
import { packCommand } from "./pack";

interface Problem {
  readonly file: string;
  readonly line: number;
  readonly what: string;
  readonly why: string;
  readonly fix: string;
}

interface Answer {
  readonly code: 0 | 1 | 2;
  readonly problems: readonly Problem[];
  readonly data: unknown;
  /** What to print without `--json`. */
  readonly text: string;
}

const WHY: Readonly<Record<string, string>> = {
  [DiagnosticSeverity.Error]: "The quiz cannot be played as written.",
  [DiagnosticSeverity.Warning]: "The quiz plays, but maybe not as you meant.",
};

const starter = (id: string): string => `# ${id}
id => ${id}
language => en

### Which planet is closest to the sun?
type => choice
answers => Mercury | Venus | Mars
correct => Mercury
explain => Mercury goes around the sun in 88 days.

### In which year did people first stand on the moon?
answers => 1969
range => 0
`;

function problemOf(file: string, diagnostic: Diagnostic): Problem {
  const line = diagnostic.location?.line ?? 1;
  return {
    file,
    line,
    what: diagnostic.message,
    why: WHY[diagnostic.severity] ?? "Worth knowing.",
    fix: diagnostic.suggestion ?? `Change line ${line}.`,
  };
}

const usage = (text: string): Answer => ({
  code: 2,
  problems: [],
  data: null,
  text,
});

async function isFile(path: string): Promise<boolean> {
  return (await stat(path).catch(() => null))?.isFile() === true;
}

async function make(id: string): Promise<Answer> {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) {
    return usage("An id is lower case letters, numbers and hyphens.");
  }
  const file = `${id}.quiz`;
  if (await isFile(resolve(file))) {
    return usage(`${file} already exists.`);
  }
  await writeFile(resolve(file), starter(id), "utf8");
  return { code: 0, problems: [], data: { file }, text: `Made ${file}` };
}

async function check(file: string): Promise<Answer> {
  const path = resolve(file);
  const { quiz, problems: includes } = await readExpanded(path);
  const assets = await checkAssets(quiz, path);
  const found = quiz.diagnostics.filter(
    (entry) => entry.severity !== DiagnosticSeverity.Info,
  );
  const problems: Problem[] = [
    ...includes.map((what) => ({
      file,
      line: 1,
      what,
      why: "A file this quiz pulls in is missing.",
      fix: "Add the file, or change the include line.",
    })),
    ...found.map((entry) => problemOf(file, entry)),
    ...assets.problems.map((entry) => ({
      file,
      line: 1,
      what: `${entry.where}: ${entry.message}`,
      why: "The quiz points at something that is not there.",
      fix: "Add the file, or change the line that names it.",
    })),
  ];
  const bad =
    quiz.questions.length === 0 ||
    assets.problems.length > 0 ||
    includes.length > 0 ||
    found.some((entry) => entry.severity === DiagnosticSeverity.Error);
  const lines = problems.map(
    (entry) => `${entry.file}:${entry.line}  ${entry.what}\n  ${entry.fix}`,
  );
  return {
    code: bad ? 1 : 0,
    problems,
    data: { questions: quiz.questions.length, rounds: quiz.rounds.length },
    text: [...lines, bad ? "Not good yet." : "All good."].join("\n"),
  };
}

async function preview(file: string): Promise<Answer> {
  const checked = await check(file);
  if (checked.code !== 0) return checked;
  const folder = await mkdtemp(join(tmpdir(), "pq-trivia-"));
  const log = console.log;
  console.log = () => {};
  const code = await packCommand([resolve(file)], { out: folder }).finally(
    () => (console.log = log),
  );
  const page = join(folder, "index.html");
  return code === 0
    ? { ...checked, data: { page }, text: `Open ${page}` }
    : usage("The preview could not be made.");
}

/** Null when the word is not one of these. */
export async function familyCommand(
  word: string,
  targets: readonly string[],
  flags: Flags,
): Promise<number | null> {
  if (word !== "new" && word !== "check" && word !== "preview") return null;
  const target = targets[0];
  let answer: Answer;
  if (target === undefined) {
    answer = usage(`${word} needs ${word === "new" ? "an id" : "a file"}.`);
  } else if (word === "new") {
    answer = await make(target);
  } else if (!(await isFile(resolve(target)))) {
    answer = usage(`${target}: no such file.`);
  } else {
    answer = await (word === "check" ? check(target) : preview(target));
  }
  if (flags["json"] === true) {
    const { problems, data } = answer;
    console.log(JSON.stringify({ ok: answer.code === 0, problems, data }));
  } else {
    (answer.code === 2 ? console.error : console.log)(answer.text);
  }
  return answer.code;
}
