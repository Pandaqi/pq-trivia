import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { buildQuiz } from "../../src/core/model/quiz";
import { accentStyle, markOf } from "../../src/ui/preact/components/roundAccent";

const read = (file: string) =>
  readFile(join(import.meta.dir, "..", "..", file), "utf8");

const DEFAULT = /var\(--theme-([\w-]+),\s*(?:var\(--accent,\s*)?(?:calc\()?var\(--neutral-[\w-]+\)/g;

describe("a quiz without a theme wears the neutral theme", () => {
  test("every colour, font and shape falls back to the core", async () => {
    const css = await read("src/themes/paper.base.css");
    const found = [...css.matchAll(DEFAULT)].map(([, name]) => name!);
    for (const name of [
      ...["ink", "muted", "paper", "raised", "surface", "line", "accent", "accent-ink"],
      ...["second", "good", "bad"],
      ...["font-heading", "font-body", "font-label", "font-code"],
      ...["corner", "line-width", "shadow"],
    ])
      expect(found).toContain(name);
    expect(css).not.toContain("Figtree");
  });

  test("the built stylesheet and the one-file player carry the core's files", async () => {
    for (const file of ["scripts/build.ts", "src/entries/standalone.ts"]) {
      const text = await read(file);
      expect(text).toContain("neutral.css");
      expect(text).toContain("neutral-font.css");
    }
  });

  test("nothing is left of the dotted paper and the uneven corners", async () => {
    const css = [
      await read("src/themes/paper.base.css"),
      await read("src/themes/paper.answers.css"),
      await read("src/themes/paper.controls.css"),
    ].join("\n");
    expect(css).not.toContain("radial-gradient(");
    expect(css).not.toContain("1.15rem 0.85rem");
    expect(css).not.toContain("rotate(-0.35deg)");
  });
});

describe("the neutral buttons", () => {
  test("come from the core: pill, dark edge and drop", async () => {
    const css = (await read("src/themes/paper.base.css")) + (await read("src/themes/paper.controls.css"));
    for (const name of ["corner", "line-width", "drop"])
      expect(css).toContain(`var(--neutral-button-${name})`);
  });
});

describe("round colours without a theme", () => {
  const colour = { base: "#111", shade: "#222", ink: "#fff" };

  test("each round takes the next mark of the neutral theme, unless turned off", () => {
    expect(accentStyle(colour, markOf(1, undefined))).toContain("--pq-mark:var(--neutral-mark-1)");
    expect(accentStyle(colour, markOf(2, true))).toContain("--pq-mark:var(--neutral-mark-2)");
    expect(accentStyle(colour, markOf(9, undefined))).toContain("--pq-mark:var(--neutral-mark-1)");
    expect(accentStyle(colour, markOf(2, false))).not.toContain("--pq-mark");
  });

  test("the stylesheet paints only an unthemed quiz with it", async () => {
    const css = await read("src/themes/paper.base.css");
    expect(css).toContain('.pq-quiz:not([data-themed]) [style*="--pq-mark"]');
    expect(css).toContain("--pq-calm-accent: var(--pq-mark);");
  });

  test("the header word is round-colors", () => {
    expect(buildQuiz("# Quiz\nround-colors => false\n\n## Round\n\n### First?\nanswers => Yes | No\ncorrect => Yes\n").meta.config["roundColors"]).toBe(false);
  });
});

describe("the question screen has air", () => {
  test("hint and answers are a large gap apart, split or not", async () => {
    const base = await read("src/themes/paper.base.css");
    const answers = await read("src/themes/paper.answers.css");
    expect(base).toMatch(/\.pq-byline,\s*\.pq-type-hint \{\s*margin-top: var\(--pq-gap-lg\);/);
    expect(answers).toMatch(/grid-template-columns: minmax\(0, 1fr\);\s*margin-top: var\(--pq-gap-lg\);/);
  });
});
