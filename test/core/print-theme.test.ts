import { describe, expect, test } from "bun:test";
import { dressTheme } from "../../src/core/quiz/theme/dress";

describe("a theme on paper", () => {
  test("gives the print sheet the theme's fonts and colours", () => {
    const source = { texts: ["## fonts\nheading => trade :: trade.ttf\n\n## colors\naccent => #884422"], folders: [""], files: ["a.theme"] };
    const { css } = dressTheme(source, (path) => path);
    const paper = css.slice(css.indexOf("@media print{.pq-print-sheet{"));
    expect(css).toContain("@media print{.pq-print-sheet{");
    expect(paper).toContain("--pq-font-heading");
  });
});
