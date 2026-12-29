import { afterEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { collect } from "../../src/cli/export/files";
import { checkThemeFiles } from "../../src/cli/themeCheck";

const ROOT = join(import.meta.dir, "..", "..");

describe("validate and themes", () => {
  let folder = "";
  afterEach(() => rm(folder, { recursive: true, force: true }));

  async function quiz(theme: string): Promise<string> {
    folder = await mkdtemp(join(tmpdir(), "pq-theme-"));
    await mkdir(join(folder, "themes", "demo"), { recursive: true });
    await writeFile(join(folder, "themes", "demo", "demo.theme"), theme);
    await writeFile(
      join(folder, "quiz.quiz"),
      "# T\ntheme => demo\n\n### Q?\ntype => open\nanswers => a\n",
    );
    return join(folder, "quiz.quiz");
  }

  test("a missing file is named with the line that asks for it", async () => {
    const file = await quiz("# Demo\n\n## art\nbackground => bg.svg\n");
    const report = await checkThemeFiles(file, "demo", "themes/");
    expect(report.label).toBe("Demo");
    expect(report.problems).toEqual([
      {
        file: "themes/demo/demo.theme",
        line: 4,
        message: "missing file: themes/demo/bg.svg",
      },
    ]);
  });

  test("the command prints file and line, and fails on a missing file", async () => {
    const file = await quiz(
      "# Demo\n\n## icons\nright => no.svg\n\n## fonts\nheading-style => heavy\n",
    );
    const child = Bun.spawn({
      cmd: [process.execPath, "src/cli/index.ts", "validate", file],
      cwd: ROOT,
      stdout: "pipe",
      stderr: "pipe",
    });
    const [output, code] = await Promise.all([
      new Response(child.stdout).text(),
      child.exited,
    ]);
    expect(output).toContain("themes/demo/demo.theme:4");
    expect(output).toContain("themes/demo/demo.theme:7");
    expect(code).toBe(1);
  });

  test("a bundle carries the theme and what it extends", async () => {
    const file = await quiz("# Demo\nextends => ../base/base.theme\n");
    await mkdir(join(folder, "themes", "base"), { recursive: true });
    await writeFile(
      join(folder, "themes", "base", "base.theme"),
      "## art\nbackground => bg.svg\n",
    );
    await writeFile(join(folder, "themes", "base", "bg.svg"), "<svg/>");
    const work = await collect(file, undefined);
    expect(Object.keys(work.files)).toEqual(
      expect.arrayContaining([
        "theme/demo/demo.theme",
        "theme/base/bg.svg",
        "source/themes/base/base.theme",
      ]),
    );
    expect(work.theme?.folders).toEqual(["../base", ""]);
  });
});
