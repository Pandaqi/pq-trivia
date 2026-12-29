import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { changeFontScale, FONT_STEP } from "../../src/ui/preact/toolbar";

const themes = join(import.meta.dir, "../../src/themes");
const RELATIVE = /^(inherit|[\d.]+(em|%)|[\d.]+pt)$/;

function sizes(css: string): string[] {
  const code = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const plain = [...code.matchAll(/(?<![\w-])font-size\s*:\s*([^;}]+)/g)].map((found) => found[1]!.trim());
  const short = [...code.matchAll(/(?<![\w-])font\s*:\s*([^;}]+)/g)]
    .map((found) => found[1]!.trim())
    .filter((value) => value !== "inherit")
    .map((value) => value.split("/")[0]!.replace(/^(\s*(\d{3}|bold|italic|normal)\s+)+/, "").trim());
  return [...plain, ...short];
}

const escapes = (value: string): boolean => {
  if (RELATIVE.test(value)) return false;
  if (!value.includes("var(--pq-text-scale")) return true;
  return false;
};

describe("the text size setting reaches every text", () => {
  test("no font size on screen escapes the scale", () => {
    const files = readdirSync(themes).filter((name) => !name.startsWith("print."));
    expect(files.length).toBeGreaterThan(5);
    for (const file of files) {
      expect(sizes(readFileSync(join(themes, file), "utf8")).filter(escapes), file).toEqual([]);
    }
  });

  test("the buttons write the scale the styles use", () => {
    const written: Record<string, string> = {};
    const root = { dataset: {}, style: { fontSize: "", setProperty: (name: string, value: string) => { written[name] = value; } } };
    changeFontScale(root as unknown as HTMLElement, FONT_STEP);
    expect(written["--pq-text-scale"]).toBe("1.2");
    expect(root.style.fontSize).toBe("120%");
  });

  test("a long word breaks instead of leaving the screen", () => {
    expect(readFileSync(join(themes, "paper.base.css"), "utf8")).toContain("overflow-wrap: break-word");
  });
});
