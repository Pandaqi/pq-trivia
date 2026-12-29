import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { scopeSelector, themeAudit } from "../../src/ui/platform/browser/theme";

const LOW_CONTRAST = {
  foreground: "--pq-ink",
  background: "--pq-paper",
  ratio: 1.2,
};

const image = (width: number, height: number) => async () => ({
  width,
  height,
});

describe("theme audit", () => {
  test("reports low contrast", async () => {
    const issues = await themeAudit({
      warnings: [LOW_CONTRAST],
      theme: null,
    });
    expect(issues).toEqual([{ kind: "contrast", ...LOW_CONTRAST }]);
  });

  test("reports a background stretched past twice its width", async () => {
    const issues = await themeAudit({
      warnings: [],
      theme: { images: ["bg.png"] },
      shownWidth: 1200,
      measure: image(400, 300),
    });
    expect(issues).toEqual([
      { kind: "image", file: "bg.png", width: 400, height: 300 },
    ]);
  });

  test("leaves a large enough background alone", async () => {
    const issues = await themeAudit({
      warnings: [],
      theme: { images: ["bg.png"] },
      shownWidth: 1200,
      measure: image(900, 600),
    });
    expect(issues).toEqual([]);
  });

  test("names a missing background", async () => {
    const issues = await themeAudit({
      warnings: [],
      theme: { images: ["https://example.test/themes/forest/gone.png?v=2"] },
      shownWidth: 1200,
      measure: async () => "missing",
    });
    expect(issues).toEqual([{ kind: "imageMissing", file: "gone.png" }]);
  });

  test("does not measure an SVG background", async () => {
    let measured = 0;
    const issues = await themeAudit({
      warnings: [],
      theme: { images: ["dots.svg", "waves.svg?x=1"] },
      shownWidth: 1200,
      measure: async () => {
        measured += 1;
        return null;
      },
    });
    expect(issues).toEqual([]);
    expect(measured).toBe(0);
  });

  test("measures the same background once", async () => {
    let measured = 0;
    await themeAudit({
      warnings: [],
      theme: { images: ["bg.png", "bg.png"] },
      shownWidth: 1200,
      measure: async () => {
        measured += 1;
        return { width: 1200, height: 800 };
      },
    });
    expect(measured).toBe(1);
  });

  test("the off switch skips contrast and images", async () => {
    let measured = 0;
    const issues = await themeAudit({
      enabled: false,
      warnings: [LOW_CONTRAST],
      theme: { images: ["gone.png"] },
      shownWidth: 1200,
      measure: async () => {
        measured += 1;
        return "missing";
      },
    });
    expect(issues).toEqual([]);
    expect(measured).toBe(0);
  });
});

describe("a theme styles its own quiz", () => {
  test("every selector stays inside the player", () => {
    expect(scopeSelector("body")).toBe(".pq-quiz");
    expect(scopeSelector(":root")).toBe(".pq-quiz");
    expect(scopeSelector("html, body")).toBe(".pq-quiz, .pq-quiz");
    expect(scopeSelector("h1, a:hover")).toBe(".pq-quiz h1, .pq-quiz a:hover");
    expect(scopeSelector("body .card")).toBe(".pq-quiz .card");
    expect(scopeSelector("*")).toBe(".pq-quiz *");
  });

  test("a rule that already names the player is left alone", () => {
    for (const own of [
      ".pq-quiz h1",
      ".pq-quiz .pq-answer:is(:hover, :focus)",
      'html[data-theme="dark"] .pq-strip',
    ]) {
      expect(scopeSelector(own)).toBe(own);
    }
  });

  test("the player's own stylesheet leaves the page around it alone", () => {
    const css = readFileSync(
      join(import.meta.dir, "../../src/themes/paper.base.css"),
      "utf8",
    );
    expect(css).not.toMatch(/^(html|body|:root)\s*[,{]/m);
  });
});
