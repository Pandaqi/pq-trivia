/** The same facts every tool gives, and the same result every time. */

import { describe as group, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe } from "../../src/entries/core";

const TEXT = `# Space
id => space
summary => A short one.
maker => Pandaqi
language => nl
topics => planets | stars
minutes => 5
players => 2..6
seed => abc

### Which planet?
media => mars.webp
answers => Mars | Venus

### Name it.
answers => Moon
`;

group("describe", () => {
  test("gives the facts of a work", () => {
    expect(describe(TEXT)).toMatchObject({
      id: "space",
      title: "Space",
      summary: "A short one.",
      kind: "quiz",
      languages: ["nl"],
      maker: "Pandaqi",
      seed: "abc",
      theme: "",
      topics: ["planets", "stars"],
      minutes: 5,
      players: [2, 6],
      ai: null,
      media: ["mars.webp"],
      count: { questions: 2 },
    });
  });

  test("the same text gives the same facts, and an id without one", () => {
    expect(describe(TEXT)).toEqual(describe(TEXT));
    expect(describe("# Moon Night\n").id).toBe("moon-night");
  });

  test("core takes no time from the clock and no chance", () => {
    const root = join(import.meta.dir, "../../src/core");
    const found = readdirSync(root, { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".ts"))
      .filter((file) => /Math\.random\s*\(|Date\.now\s*\(|new Date\(\s*\)|performance\.now\s*\(/.test(readFileSync(join(root, file), "utf8")));
    expect(found).toEqual([]);
  });
});
