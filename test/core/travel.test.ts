import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { THINGS } from "@thewaywardmelody/wayward-syntax/theme";
import { contrastRatio, parseColor } from "../../src/core/values/contrast";
import { checkTheme } from "../../src/core/quiz/theme/check";
import { dressTheme, resolveQuiz } from "../../src/core/quiz/theme/dress";
import { QUIZ_LOOK } from "../../src/core/quiz/theme/look";
import { readTheme } from "../../src/core/quiz/theme/source";

const NAMES = ["ravenwood", "vincent"];
const FOLDER = join(import.meta.dir, "..", "fixtures", "travel");
const read = (path: string) =>
  readFile(path, "utf8").then(
    (text) => text.replaceAll("\r\n", "\n"),
    () => null,
  );

const load = async (name: string) =>
  (await readTheme(
    `${join(FOLDER, name, name)}.theme`.replaceAll("\\", "/"),
    read,
  ))!;

const ratio = (front: string, back: string) =>
  contrastRatio(parseColor(front)!, parseColor(back)!);

describe("the travel test", () => {
  test("a quiz shows the ten things", () => {
    expect(Object.keys(QUIZ_LOOK.wears ?? {}).sort()).toEqual(
      [...THINGS].sort(),
    );
  });

  for (const name of NAMES) {
    test(`${name} dresses a quiz without a change`, async () => {
      const source = await load(name);
      expect(checkTheme(source)).toEqual([]);
      const dressed = dressTheme(source, (path) => path);
      expect(dressed.attributes["data-wears"]?.split(" ").sort()).toEqual(
        [...THINGS].sort(),
      );
      for (const thing of THINGS) {
        expect(dressed.css).toContain(`[data-thing="${thing}"]`);
        expect(dressed.css).toContain(`--theme-${thing}-`);
      }
    });

    test(`${name} stays readable, light and dark`, async () => {
      const source = await load(name);
      for (const display of ["light", "dark"] as const) {
        const theme = resolveQuiz(source, display);
        for (const thing of THINGS.filter((one) => one !== "line")) {
          const { fill, ink } = theme.look[thing];
          const back = fill === "transparent" ? theme.colors["paper"]! : fill;
          expect([display, thing, ratio(ink, back) >= 4.5]).toEqual([
            display,
            thing,
            true,
          ]);
        }
      }
    });
  }
});
