import { afterEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { convertTheme } from "../../scripts/convertTheme";
import { collect } from "../../src/cli/export/files";
import { checkThemeFiles } from "../../src/cli/themeCheck";
import { dressTheme } from "../../src/core/quiz/theme/dress";
import { readTheme, type ThemeSource } from "../../src/core/quiz/theme/source";
import before from "../fixtures/themes/before.json";

const ROOT = join(import.meta.dir, "..", "..");
const text = (path: string) =>
  readFile(path, "utf8").then((found) => found.replaceAll("\r\n", "\n"), () => null);

/** Declarations of the rules that hold without a mood, later ones winning. */
function declared(css: string): Map<string, string> {
  const found = new Map<string, string>();
  for (const [, selector = "", body = ""] of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (selector.includes("data-mood") || !/\.pq-quiz(\[data-themed(="on")?\])?\s*$/.test(selector.trim())) continue;
    for (const one of body.split(";")) {
      const at = one.indexOf(":");
      if (at > 0) found.set(one.slice(0, at).trim(), one.slice(at + 1).trim());
    }
  }
  return found;
}

const plain = (value: string) =>
  value.toLowerCase().replace(/light-dark\((#\w+),\s*\1\)/g, "$1").replaceAll('"', "").replace(/,\s*/g, ",");

/** What a token ends up as: the player's mapping, then the theme's own sheet. */
function effective(css: string): (name: string) => string {
  const all = declared(css);
  const value = (name: string): string =>
    plain((all.get(name) ?? "").replace(/var\((--theme-[\w-]+)\)/g, (_, inner: string) => all.get(inner) ?? ""));
  return value;
}

async function same(source: ThemeSource, sheet: string, was: (typeof before)[number]["was"]) {
  const dressed = dressTheme(source, (path) => path);
  const token = effective(`${dressed.css}\n${sheet}`);
  for (const [name, value] of Object.entries(was.tokens)) {
    expect([name, token(name)]).toEqual([name, plain(value)]);
  }
  for (const font of was.fonts) {
    expect(dressed.css).toContain(`font-family:"${font.family}";src:url("${font.file}")`);
    expect(token(`--pq-font-${font.slot}`)).toStartWith(plain(font.family));
  }
  expect(dressed.images).toEqual(was.backgrounds);
  expect(dressed.strength).toBe(was.backgroundAlpha);
  if (was.boldHeadings) expect(token("--pq-heading-weight")).toBe("700");
  for (const [mood, scheme] of Object.entries(was.schemes as Record<string, { bg: string; text: string }>)) {
    const rules = dressed.css.split("\n").filter((line) => line.includes(`[data-mood="${mood}"]`)).join("");
    expect(rules).toContain(`--theme-paper:${scheme.bg}`);
    expect(rules).toContain(`--theme-ink:${scheme.text}`);
  }
}

describe("the converted themes", () => {
  for (const { name, folder, old, was } of before) {
    test(`${name} gives the same colours, fonts and backgrounds`, async () => {
      const source = await readTheme(`${folder}/${name}.theme`, (path) => text(join(ROOT, path)));
      expect(source).not.toBeNull();
      await same(source!, (await text(join(ROOT, folder, "style.css"))) ?? "", was);
    });

    test(`${name} converts from the old file by script`, async () => {
      const paper = (await text(join(ROOT, "src/themes/paper.base.css")))!;
      const made = convertTheme(old, "", paper);
      await same({ texts: [made.theme], folders: [""], files: [`${name}.theme`] }, made.css, was);
    });
  }
});

describe("validate and themes", () => {
  let folder = "";
  afterEach(() => rm(folder, { recursive: true, force: true }));

  async function quiz(theme: string): Promise<string> {
    folder = await mkdtemp(join(tmpdir(), "pq-theme-"));
    await mkdir(join(folder, "themes", "demo"), { recursive: true });
    await writeFile(join(folder, "themes", "demo", "demo.theme"), theme);
    await writeFile(join(folder, "quiz.quiz"), "# T\ntheme => demo\n\n### Q?\ntype => open\nanswers => a\n");
    return join(folder, "quiz.quiz");
  }

  test("a missing file is named with the line that asks for it", async () => {
    const file = await quiz("# Demo\n\n## art\nbackground => bg.svg\n");
    const report = await checkThemeFiles(file, "demo", "themes/");
    expect(report.label).toBe("Demo");
    expect(report.problems).toEqual([
      { file: "themes/demo/demo.theme", line: 4, message: "missing file: themes/demo/bg.svg" },
    ]);
  });

  test("the command prints file and line, and fails on a missing file", async () => {
    const file = await quiz("# Demo\n\n## icons\nright => no.svg\n\n## quiz\nheadings => heavy\n");
    const child = Bun.spawn({ cmd: [process.execPath, "src/cli/index.ts", "validate", file], cwd: ROOT, stdout: "pipe", stderr: "pipe" });
    const [output, code] = await Promise.all([new Response(child.stdout).text(), child.exited]);
    expect(output).toContain("themes/demo/demo.theme:4");
    expect(output).toContain("themes/demo/demo.theme:7");
    expect(code).toBe(1);
  });

  test("a bundle carries the theme and what it extends", async () => {
    const file = await quiz("# Demo\nextends => ../base/base.theme\n");
    await mkdir(join(folder, "themes", "base"), { recursive: true });
    await writeFile(join(folder, "themes", "base", "base.theme"), "## art\nbackground => bg.svg\n");
    await writeFile(join(folder, "themes", "base", "bg.svg"), "<svg/>");
    const work = await collect(file, undefined);
    expect(Object.keys(work.files)).toEqual(
      expect.arrayContaining(["theme/demo/demo.theme", "theme/base/bg.svg", "source/themes/base/base.theme"]),
    );
    expect(work.theme?.folders).toEqual(["../base", ""]);
  });
});
