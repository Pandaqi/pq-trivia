import { describe, expect, test } from "bun:test";
import { LOOKS, THINGS } from "@thewaywardmelody/wayward-syntax/theme";
import { checkTheme } from "../../src/core/quiz/theme/check";
import { backgroundFor, dressTheme } from "../../src/core/quiz/theme/dress";
import { readTheme, themeFile } from "../../src/core/quiz/theme/source";

const FILES: Record<string, string> = {
  "themes/base/base.theme": [
    "# Base",
    "",
    "## colors",
    "paper => #fdf6e3",
    "ink => #222018",
    "accent => #8a3b12",
    "",
    "## art",
    "background => a.svg | b.svg",
  ].join("\n"),
  "themes/forest/forest.theme": [
    "# Forest",
    "extends => ../base/base.theme",
    "css => style.css",
    "",
    "## colors",
    "accent => #1d5c3f",
    "",
    "## shape",
    "corner => 2px",
    "",
    "## feel",
    "motion => none",
    "",
    "## icons",
    "right => leaf.svg",
    "",
    "## sound",
    "right => chime.mp3",
    "",
    "## mood: night",
    "paper => #0d1b34",
    "",
    "## fonts",
    "heading-style => bold",
    "",
    "## look",
    "choice => sticker",
    "",
    "### choice",
    "color => #b8432f",
  ].join("\n"),
};

const read = async (path: string) => FILES[path] ?? null;

async function forest() {
  const source = await readTheme("forest", read);
  if (source === null) throw new Error("no theme");
  return source;
}

const url = (path: string) => `u/${path}`;

describe("where a theme is", () => {
  test("a name, a folder and a file", () => {
    expect(themeFile("forest")).toBe("themes/forest/forest.theme");
    expect(themeFile("forest", "looks/")).toBe("looks/forest/forest.theme");
    expect(themeFile("art/forest/")).toBe("art/forest/forest.theme");
    expect(themeFile("art/x.theme")).toBe("art/x.theme");
    expect(themeFile("art/x.css?v=2")).toBe("art/x.css?v=2");
  });

  test("a stylesheet on its own is a theme", async () => {
    const source = await readTheme("skin/x.css", read);
    expect(source?.texts).toEqual(["css => x.css"]);
    expect(dressTheme(source!, url).sheet).toBe("u/x.css");
  });

  test("extends starts from another theme, oldest first", async () => {
    const source = await forest();
    expect(source.files).toEqual([
      "themes/base/base.theme",
      "themes/forest/forest.theme",
    ]);
    expect(source.folders).toEqual(["../base", ""]);
    expect(await readTheme("nothing", read)).toBeNull();
  });
});

describe("dressing a quiz", () => {
  test("the parts reach the player", async () => {
    const dressed = dressTheme(await forest(), url);
    expect(dressed.label).toBe("Forest");
    expect(dressed.sheet).toBe("u/style.css");
    expect(dressed.css).toContain("--theme-accent:light-dark(#1d5c3f,");
    expect(dressed.css).toContain("--pq-accent:var(--theme-accent)");
    expect(dressed.css).toContain("--pq-r-md:var(--theme-corner)");
    expect(dressed.css).toContain("--pq-heading-weight:700");
    expect(dressed.css).toContain("--theme-choice-line:#b8432f");
    expect(dressed.css).not.toContain("[data-themed]{--theme");
    expect(dressed.attributes).toEqual({
      "data-wears": "choice",
      "data-look-choice": "sticker",
    });
    expect(dressed.css).toContain("var(--theme-icon-right)");
    expect(dressed.motion).toBe("none");
    expect(dressed.sounds).toEqual({ right: "u/chime.mp3" });
    expect(dressed.images).toEqual(["u/../base/a.svg", "u/../base/b.svg"]);
  });

  test("a mood is a second set of colours", async () => {
    const dressed = dressTheme(await forest(), url);
    expect(dressed.moods).toEqual(["night"]);
    expect(dressed.css).toContain('[data-mood="night"]');
    expect(dressed.css).toContain("--theme-paper:#0d1b34");
  });

  test("a background is stable per question", () => {
    const list = ["a.svg", "b.svg"];
    expect(backgroundFor(list, "question-7")).toBe(
      backgroundFor(list, "question-7"),
    );
    expect(list).toContain(backgroundFor(list, "question-7") ?? "");
    expect(backgroundFor([], "x")).toBeNull();
  });

  test("every look does something", () => {
    for (const thing of THINGS) {
      for (const look of LOOKS[thing]) {
        const text = `## look\n${thing} => ${look}\n`;
        const dressed = dressTheme(
          { texts: [text], folders: [""], files: ["x.theme"] },
          url,
        );
        expect(dressed.attributes[`data-look-${thing}`]).toBe(look);
        expect(dressed.css).toContain(`[data-thing="${thing}"]`);
      }
    }
  });
});

describe("checking a theme", () => {
  test("a wrong word is reported with its file and line", async () => {
    const problems = checkTheme({
      texts: ["# X\n\n## look\n\n### choice\nlook => stiker\n"],
      folders: [""],
      files: ["themes/x/x.theme"],
    });
    expect(problems).toEqual([
      expect.objectContaining({ file: "themes/x/x.theme", line: 6 }),
    ]);
    expect(problems[0]?.message).toContain("sticker");
  });

  test("weak contrast is reported with its line, in moods too", () => {
    const problems = checkTheme({
      texts: [
        "## colors\npaper => #ffffff\nink => #eeeeee\n\n## mood: night\npaper => #000000\nink => #111111\n",
      ],
      folders: [""],
      files: ["x.theme"],
    });
    expect(problems.map((one) => one.line)).toEqual(
      expect.arrayContaining([3, 7]),
    );
  });
});
