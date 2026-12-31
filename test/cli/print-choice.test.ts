import { describe, expect, test } from "bun:test";
import type { Page, Paper } from "../../src/cli/browser";
import { PRINT_PAGE, printFiles, printPage } from "../../src/cli/export/print";

describe("what an export prints", () => {
  test("landscape questions, a sheet with only the answers and the matching form", async () => {
    const drawn: string[] = [];
    const sizes: string[] = [];
    const page = {
      open: async () => {},
      evaluate: async (script: string) => void drawn.push(/variant: "([\w-]+)"/.exec(script)![1]!),
      pdf: async (paper: Paper) => (sizes.push(paper.width > paper.height ? "wide" : "tall"), new TextEncoder().encode("%PDF")),
    } as unknown as Page;
    const files = await printFiles(page, ".", { id: "x", text: "# X", languages: ["en"] });
    expect(Object.keys(files).slice(0, 3)).toEqual(["print/en/x-questions-a4.pdf", "print/en/x-answers-a4.pdf", "print/en/x-form-a4.pdf"]);
    expect(Object.keys(files)).toHaveLength(3);
    expect(drawn.slice(0, 3)).toEqual(["questions", "key", "form"]);
    expect(sizes.slice(0, 3)).toEqual(["wide", "tall", "tall"]);
  });

  test("the paper wears the quiz's theme", () => {
    expect(printPage(null)).toBe(PRINT_PAGE);
    expect(printPage({ folder: "../theme/", settings: "font => X" })).toContain('<script id="quiz-theme" type="text/plain" data-folder="../theme/">');
  });
});
