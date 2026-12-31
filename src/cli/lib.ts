/** Shared CLI helpers. Files in, models out. No DOM. */

import { isUtf8 } from "node:buffer";
import { ALL_EXTENSIONS, quizFileNames } from "../core/values/files";
import { readFile, writeFile, copyFile, mkdir, stat } from "node:fs/promises";
import { basename, dirname, join, relative, resolve } from "node:path";
import {
  countBySeverity,
  DiagnosticCodes,
  DiagnosticSeverity,
  formatDiagnostic,
  syntaxWarning,
  type Diagnostic,
} from "../core/syntax/diagnostics";
import type { QuizModel } from "../core/model/quiz";
import { buildQuiz } from "../core/model/quiz";
import { expandIncludes } from "../core/content/include";
import type { GradeReport } from "../core/grading/report";
import { GradeBand, formatDuration } from "../core/grading/report";
import { AnswerMark, markOf } from "../core/values/marks";

export const ROOT = join(import.meta.dir, "..", "..");
export const EXTENSIONS = new RegExp(`\\.(${ALL_EXTENSIONS.join("|")})$`, "i");

export type Flags = Readonly<Record<string, string | true>>;

export interface ParsedArgs {
  readonly flags: Flags;
  readonly targets: string[];
}

/** These never take a value, so `--zip quiz.quiz` keeps its file. */
const SWITCHES = new Set(["answers", "assets", "csv", "json", "letter", "site", "strict", "write", "zip"]);

/** Flags, their values and the paths that are neither. */
export function parseArgs(arguments_: readonly string[]): ParsedArgs {
  const flags: Record<string, string | true> = {};
  const targets: string[] = [];
  for (let index = 0; index < arguments_.length; index += 1) {
    const argument = arguments_[index];
    if (argument === undefined) {
      continue;
    }
    if (!argument.startsWith("--")) {
      targets.push(argument);
      continue;
    }
    const key = argument.slice(2);
    const next = arguments_[index + 1];
    if (!SWITCHES.has(key) && next !== undefined && !next.startsWith("--")) {
      flags[key] = next;
      index += 1;
    } else {
      flags[key] = true;
    }
  }
  return { flags, targets };
}

export function relativeName(path: string): string {
  return relative(process.cwd(), path).replaceAll("\\", "/");
}

export interface ResolvedTargets {
  readonly files: readonly string[];
  /** Paths that are missing or are not quiz files. */
  readonly problems: readonly string[];
}

export async function resolveTargets(
  targets: readonly string[],
): Promise<ResolvedTargets> {
  const files: string[] = [];
  const problems: string[] = [];
  for (const target of targets) {
    const path = resolve(target);
    const info = await stat(path).catch(() => null);
    if (info === null) {
      problems.push(`${target}: no such file or folder.`);
      continue;
    }
    if (info.isFile()) {
      if (EXTENSIONS.test(target)) {
        files.push(path);
      } else {
        problems.push(
          `${target}: not a quiz file. Pass a quiz file (.quiz, .trivia, .md or .txt) or a folder.`,
        );
      }
      continue;
    }
    if (!info.isDirectory()) {
      problems.push(`${target}: not a file or a folder.`);
      continue;
    }
    // Per folder: its .quiz files, else its plain text.
    const folders = new Map<string, string[]>();
    const glob = new Bun.Glob(`**/*.{${ALL_EXTENSIONS.join(",")}}`);
    for await (const found of glob.scan({ cwd: path, onlyFiles: true })) {
      const file = join(path, found);
      folders.set(dirname(file), [...(folders.get(dirname(file)) ?? []), basename(file)]);
    }
    for (const [folder, names] of folders) {
      files.push(...quizFileNames(names).map((name) => join(folder, name)));
    }
  }
  return { files: files.sort(), problems };
}

/** A quiz file as text: UTF-8, or what Windows PowerShell writes: UTF-16, or old ANSI. */
export async function readText(path: string): Promise<string> {
  const data = await readFile(path);
  return data[0] === 0xff && data[1] === 0xfe ? data.toString("utf16le", 2) : isUtf8(data) ? data.toString("utf8") : new TextDecoder("windows-1252").decode(data);
}

export async function readQuiz(path: string): Promise<QuizModel> {
  const text = await readText(path);
  return buildQuiz(text, { file: relativeName(path) });
}

/** Every quiz file under the target's folder, keyed the way includes write it. */
export async function readBank(path: string): Promise<Map<string, string>> {
  const base = dirname(path);
  const files = new Map<string, string>();
  const glob = new Bun.Glob(`**/*.{${ALL_EXTENSIONS.join(",")}}`);
  for await (const found of glob.scan({ cwd: base, onlyFiles: true })) {
    files.set(
      found.replaceAll("\\", "/"),
      await readText(join(base, found)),
    );
  }
  files.set(
    relative(base, path).replaceAll("\\", "/"),
    await readText(path),
  );
  return files;
}

export interface ExpandedQuiz {
  /** The file with every `#include` written out. */
  readonly text: string;
  readonly quiz: QuizModel;
  readonly problems: readonly string[];
  readonly files: readonly string[];
}

export async function readExpanded(path: string): Promise<ExpandedQuiz> {
  const bank = await readBank(path);
  const own = relativeName(path);
  const key = relative(dirname(path), path).replaceAll("\\", "/");
  const text = bank.get(key) ?? (await readText(path));
  const expanded = expandIncludes({ name: key, text }, bank);
  return {
    text: expanded.text,
    quiz: buildQuiz(expanded.text, { file: own }),
    problems: expanded.problems,
    files: expanded.files,
  };
}

export async function buildWithIncludes(path: string): Promise<{
  quiz: QuizModel;
  problems: readonly string[];
  files: readonly string[];
}> {
  const expanded = await readExpanded(path);
  return {
    quiz: expanded.quiz,
    problems: expanded.problems,
    files: expanded.files,
  };
}

export function reportDiagnostics(diagnostics: readonly Diagnostic[]): {
  errors: number;
  warnings: number;
} {
  for (const diagnostic of diagnostics) {
    console.log(formatDiagnostic(diagnostic));
  }
  return {
    errors: countBySeverity(diagnostics, DiagnosticSeverity.Error),
    warnings: countBySeverity(diagnostics, DiagnosticSeverity.Warning),
  };
}

/**
 * The one gate for commands that write. Parse errors or missing includes mean
 * no output: a half-parsed quiz on disk is worse than an error message.
 *
 * Exits the process, so it belongs at the edge, not in a library.
 */
export function requireCleanQuiz(
  quiz: QuizModel,
  problems: readonly string[],
): void {
  for (const problem of problems) {
    const diagnostic = syntaxWarning(DiagnosticCodes.InvalidLine, problem);
    console.log(`${diagnostic.code} ${diagnostic.message}`);
  }
  const counted = reportDiagnostics(quiz.diagnostics);
  if (problems.length > 0 || counted.errors > 0) {
    console.error("Fix the errors first. Nothing was written.");
    process.exit(1);
  }
}

function bandLabel(band: GradeBand): string {
  switch (band) {
    case GradeBand.Excellent:
      return "Excellent";
    case GradeBand.Good:
      return "Good";
    case GradeBand.Fair:
      return "Fair";
    case GradeBand.Practice:
      return "Keep practising";
    case GradeBand.Empty:
    default:
      return "No points";
  }
}

function statusMark(question: GradeReport["questions"][number]): string {
  if (question.correct) {
    return markOf(true);
  }
  if (question.answered) {
    return markOf(false);
  }
  return AnswerMark.Skipped;
}

export function reportText(report: GradeReport): string {
  const lines = [
    report.title.length > 0 ? report.title : "Quiz",
    `Score: ${report.points} / ${report.maxPoints} (${report.percent}%) — ${bandLabel(report.band)}`,
    `Correct ${report.correct}, wrong ${report.wrong}, skipped ${report.unanswered}`,
  ];
  if (report.durationMs !== null) {
    lines.push(`Time: ${formatDuration(report.durationMs)}`);
  }
  lines.push("");
  for (const question of report.questions) {
    const mark = statusMark(question);
    lines.push(
      `${mark} ${question.index + 1}. ${question.title} (${question.points}/${question.maxPoints})`,
    );
    for (const part of question.parts) {
      if (part.correct) {
        continue;
      }
      lines.push(
        `    ${part.label}: "${part.given}" should be "${part.expected}"`,
      );
    }
  }
  return lines.join("\n");
}

/**
 * Copy a quiz's media next to the HTML.
 *
 * A pack that points at `media/crowd.jpg` on the author's laptop is not
 * offline. Absolute URLs are left alone: they are somebody else's network.
 */
export async function copyMedia(
  paths: readonly string[],
  baseDir: string,
  outDir: string,
  subFolder: string,
): Promise<{ copied: number; missing: string[] }> {
  const missing: string[] = [];
  let copied = 0;
  for (const path of new Set(paths)) {
    if (
      path.length === 0 ||
      /^[a-z][a-z0-9+.-]*:/i.test(path) ||
      path.startsWith("//")
    ) {
      continue;
    }
    const from = join(baseDir, subFolder, path);
    const exists = await stat(from).then(
      () => true,
      () => false,
    );
    if (!exists) {
      missing.push(path);
      continue;
    }
    const to = join(outDir, subFolder, path);
    await mkdir(dirname(to), { recursive: true });
    await copyFile(from, to);
    copied += 1;
  }
  return { copied, missing };
}

/** `.bak` next to the file, only when a write is really going to happen. */
export async function backup(path: string): Promise<void> {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  await copyFile(path, `${path}.${stamp}.bak`);
}

export async function writeText(path: string, text: string): Promise<void> {
  await writeFile(path, text, "utf8");
}

/** Read every file a signature names. Missing ones are named by `verifyPack`. */
export async function readPackFiles(
  root: string,
  paths: readonly string[],
): Promise<Record<string, Uint8Array>> {
  const files: Record<string, Uint8Array> = {};
  for (const path of paths) {
    try {
      files[path] = await readFile(join(root, path));
    } catch {
      // Missing files are reported by `verifyPack`, with their names.
    }
  }
  return files;
}
