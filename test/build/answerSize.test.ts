import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Answers are read from the back of a classroom: from a projector and from paper.
const sheet = (name: string) => readFileSync(join(import.meta.dir, "../../src/themes", `${name}.css`), "utf8");

/** The pixels of a CSS length built from rem, vw, vh, min() and clamp(). */
const pixels = (value: string, width: number, height: number): number => {
  const script = value
    .replace(/(-?[\d.]+)rem/g, "($1*16)")
    .replace(/(-?[\d.]+)vw/g, `($1*${width / 100})`)
    .replace(/(-?[\d.]+)vh/g, `($1*${height / 100})`)
    .replace(/clamp\(/g, "clamp(")
    .replace(/min\(/g, "Math.min(");
  const clamp = (low: number, wanted: number, high: number) => Math.min(high, Math.max(low, wanted));
  return new Function("clamp", `return ${script}`)(clamp) as number;
};

const variable = (css: string, name: string) => new RegExp(`--${name}:\\s*([^;]+);`).exec(css)?.[1] ?? "";

describe("answers can be read from across the room", () => {
  const answer = variable(sheet("paper.base"), "pq-answer-size");
  const large = variable(sheet("large-print"), "pq-answer-size");

  test("on a projector they are about 40 px, like the first version", () => {
    expect(pixels(answer, 1920, 1080)).toBeGreaterThanOrEqual(38);
  });
  test("on a low laptop screen they stay large, on a phone they fit", () => {
    expect(pixels(answer, 1366, 768)).toBeGreaterThanOrEqual(32);
    expect(pixels(answer, 375, 812)).toBeGreaterThanOrEqual(18);
    expect(pixels(answer, 375, 812)).toBeLessThanOrEqual(22);
  });
  test("large print is never smaller than the normal look", () => {
    for (const [width, height] of [[1920, 1080], [1366, 768], [375, 812]] as const) {
      expect(pixels(large, width, height)).toBeGreaterThanOrEqual(pixels(answer, width, height));
    }
  });
  test("on paper they are at least 16 pt", () => {
    expect(Number.parseFloat(variable(sheet("print.pages"), "pq-answer-size"))).toBeGreaterThanOrEqual(16);
  });
});
