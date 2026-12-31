/** `export` makes the folder the store sells and the sites accept. */

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { findBrowser } from "../../src/cli/browser";

const CLI = join(import.meta.dir, "..", "..", "src", "cli", "index.ts");

const QUIZ = `# Small Space
id => small-space
summary => Two questions about space.
language => en
maker => Pandaqi
seed => small

### Which planet is closest to the sun?
answers => Mercury | Venus | Mars
correct => Mercury
media => planet.svg { alt="A planet" }

### In which year did people first stand on the moon?
answers => 1969
`;

const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="#c60"/></svg>';

const made: string[] = [];

function folder(): string {
  const path = mkdtempSync(join(tmpdir(), "pq-export-"));
  made.push(path);
  writeFileSync(join(path, "small.quiz"), QUIZ, "utf8");
  writeFileSync(join(path, "planet.svg"), SVG, "utf8");
  return path;
}

const run = (cwd: string, args: string[], env: Record<string, string> = {}) =>
  spawnSync(process.execPath, [CLI, ...args], {
    cwd,
    encoding: "utf8",
    env: { ...process.env, ...env },
    timeout: 100_000,
  });

const NO_BROWSER = { PQ_BROWSER: join(tmpdir(), "there-is-no-browser.exe") };

afterAll(() => made.splice(0).forEach((path) => rmSync(path, { recursive: true, force: true })));

describe("export refuses", () => {
  test("without a browser: says what, why and how, and writes nothing", () => {
    const cwd = folder();
    const result = run(cwd, ["export", "small.quiz"], NO_BROWSER);
    expect(result.status).toBe(2);
    for (const word of ["What:", "Why:", "How:", "PQ_BROWSER"]) {
      expect(result.stderr).toContain(word);
    }
    expect(existsSync(join(cwd, "small-space"))).toBe(false);
  });

  test("a work with a mistake", () => {
    const cwd = folder();
    writeFileSync(join(cwd, "bad.quiz"), "# Nothing here\n", "utf8");
    const result = run(cwd, ["export", "bad.quiz", "--json"], NO_BROWSER);
    expect(result.status).toBe(1);
    expect(JSON.parse(result.stdout).ok).toBe(false);
  });

  test("to overwrite a folder that is not a bundle", () => {
    const cwd = folder();
    mkdirSync(join(cwd, "small-space"));
    writeFileSync(join(cwd, "small-space", "mine.txt"), "keep me", "utf8");
    const result = run(cwd, ["export", "small.quiz"]);
    expect(result.status).toBe(2);
    expect(readFileSync(join(cwd, "small-space", "mine.txt"), "utf8")).toBe("keep me");
  });

  test("pack is gone, export took over", () => {
    expect(run(folder(), ["pack", "small.quiz"]).status).toBe(2);
  });
});

function webpSize(path: string): string {
  const bytes = readFileSync(path);
  const kind = bytes.toString("ascii", 12, 16);
  if (kind === "VP8X") return `${bytes.readUIntLE(24, 3) + 1}x${bytes.readUIntLE(27, 3) + 1}`;
  if (kind === "VP8 ") return `${bytes.readUInt16LE(26) & 0x3fff}x${bytes.readUInt16LE(28) & 0x3fff}`;
  const bits = bytes.readUInt32LE(21);
  return `${(bits & 0x3fff) + 1}x${((bits >> 14) & 0x3fff) + 1}`;
}

/** Width and height of the first page, in whole points. */
function pageSize(path: string): number[] {
  const box = /\/MediaBox\s*\[\s*0 0 ([\d.]+) ([\d.]+)/.exec(readFileSync(path, "latin1"));
  return box === null ? [] : [Math.round(Number(box[1])), Math.round(Number(box[2]))];
}

const NEEDS = findBrowser() === null ? " (skipped: no Chrome or Edge here)" : "";

describe.skipIf(findBrowser() === null)(`export with a browser${NEEDS}`, () => {
  let out = "";
  let cwd = "";
  let status: number | null = null;
  let answer: { ok: boolean; data: { folder: string; zip: string } };

  beforeAll(() => {
    cwd = folder();
    const result = run(cwd, ["export", "small.quiz", "--zip", "--json", "--letter"]);
    status = result.status;
    if (status !== 0) console.error(result.stdout, result.stderr);
    answer = JSON.parse(result.stdout || "{}");
    out = join(cwd, "small-space");
  }, 100_000);

  test("answers with one JSON object", () => {
    expect(status).toBe(0);
    expect(answer.ok).toBe(true);
    expect(existsSync(answer.data.zip)).toBe(true);
  });

  test("holds everything bundle.json lists, and nothing else", () => {
    const bundle = JSON.parse(readFileSync(join(out, "bundle.json"), "utf8"));
    expect(bundle).toMatchObject({ id: "small-space", title: "Small Space", kind: "quiz", framework: "pq-trivia", languages: ["en"], ai: null });
    const files = readdirSync(out, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => join(entry.parentPath, entry.name).slice(out.length + 1).replaceAll("\\", "/"))
      .filter((file) => file !== "bundle.json");
    expect(bundle.files).toEqual(files.sort());
    for (const file of ["index.html", "pq-trivia.js", "source/quiz.quiz", "source/planet.svg", "theme/paper.css"]) {
      expect(bundle.files).toContain(file);
    }
  });

  test("has pictures of the right sizes", () => {
    expect(webpSize(join(out, "assets/thumbnail.webp"))).toBe("800x600");
    expect(webpSize(join(out, "assets/banner.webp"))).toBe("1600x600");
    for (const shot of [1, 2, 3]) {
      expect(webpSize(join(out, `assets/shot-${shot}.webp`))).toBe("1200x800");
    }
  });

  test("prints the quiz, the answers and the form on A4, and Letter with --letter, without today's date", () => {
    for (const work of ["questions", "answers", "form"]) {
      // The questions are printed landscape, the two sheets portrait.
      const turned = (size: number[]) => (work === "questions" ? [...size].reverse() : size);
      // The browser snaps a page to its own pixels, so a point either way.
      const a4 = turned(pageSize(join(out, `print/en/small-space-${work}-a4.pdf`)));
      expect(Math.abs(a4[0]! - 595) + Math.abs(a4[1]! - 842)).toBeLessThanOrEqual(2);
      // The browser snaps a page to its own pixels, so a point either way.
      const letter = turned(pageSize(join(out, `print/en/small-space-${work}-letter.pdf`)));
      expect(Math.abs(letter[0]! - 612) + Math.abs(letter[1]! - 792)).toBeLessThanOrEqual(2);
      expect(readFileSync(join(out, `print/en/small-space-${work}-a4.pdf`), "latin1")).not.toContain(`D:${new Date().getFullYear()}`);
    }
  });
});
