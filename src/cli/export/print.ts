/** The PDFs: the quiz, the answers and the answer form. */

import { pathToFileURL } from "node:url";
import { join } from "node:path";
import type { Page, Paper } from "../browser";
import { escapeHtml } from "./page";

export type PaperSize = "a4" | "letter";

const MARGIN = 12;
const PAPERS: Readonly<Record<PaperSize, Paper>> = {
  a4: { width: 210, height: 297, margin: MARGIN },
  letter: { width: 215.9, height: 279.4, margin: MARGIN },
};
const PIXELS_PER_MM = 96 / 25.4;
const PAPER_FILES = [
  { name: "questions", variant: "questions", wide: true },
  { name: "answers", variant: "key", wide: false },
  { name: "form", variant: "form", wide: false },
] as const;
const FIXED_DATE = "19800101000000+00'00'";

/** A4 fits on Letter paper when printed at "fit to page", so Letter is only made on request. */
export function paperSizes(letter = false): PaperSize[] {
  return letter ? ["a4", "letter"] : ["a4"];
}

/**
 * A PDF carries the moment it was made. Overwrite it, at the same length, so
 * the table of offsets stays right.
 */
export function stablePdf(pdf: Uint8Array): Uint8Array {
  const text = Buffer.from(pdf)
    .toString("latin1")
    .replace(/(\/(?:CreationDate|ModDate)\s*\(D:)([^)]*)/g, (_, key: string, date: string) =>
      `${key}${FIXED_DATE.slice(0, date.length).padEnd(date.length)}`,
    )
    .replace(/\/ID\s*\[[^\]]*\]/g, (id) => `/ID${id.slice(3).replace(/[0-9a-f]/gi, "0")}`);
  return new Uint8Array(Buffer.from(text, "latin1"));
}

/** A badge caught halfway its little jump makes two runs differ. */
const STILL = "*,*::before,*::after{animation:none!important;transition:none!important}";

export const PRINT_PAGE = `<!doctype html>
<html data-pq-boot="off">
<head><meta charset="utf-8"><base href="source/"><style>${STILL}</style></head>
<body><div class="pq-print-only"></div><script src="../pq-trivia.js"></script></body>
</html>
`;

/** Draws one kind of paper in the page, and waits until it is all there. */
function drawing(text: string, language: string, variant: string): string {
  return `(async () => {
    const quiz = PQTrivia.createQuiz({ config: { languageDefault: ${JSON.stringify(language)}, uiLanguage: ${JSON.stringify(language)} } });
    await quiz.load({ type: "text", text: ${JSON.stringify(text)}, file: "quiz.quiz" });
    const carried = document.getElementById("quiz-theme");
    const theme = carried && PQTrivia.themeFromText(carried.textContent, carried.dataset.folder);
    if (theme) {
      PQTrivia.setTheme(theme);
      await theme.ready;
    }
    const sheet = PQTrivia.mountPrintSheet(quiz, document.querySelector(".pq-print-only"), { variant: ${JSON.stringify(variant)} });
    await document.fonts.ready;
    await Promise.all([...document.images].map((image) => (image.loading = "eager", image.decode().catch(() => {}))));
    sheet.fit();
  })()`;
}

export function printPage(theme: { readonly folder: string; readonly settings: string } | null): string {
  if (theme === null) return PRINT_PAGE;
  const carried = `<script id="quiz-theme" type="text/plain" data-folder="${escapeHtml(theme.folder)}">${theme.settings.replaceAll("</script", "<\\/script")}</script>`;
  return PRINT_PAGE.replace("</body>", () => `${carried}</body>`);
}

export async function printFiles(
  page: Page,
  stage: string,
  quiz: { readonly id: string; readonly text: string; readonly languages: readonly string[]; readonly letter?: boolean },
): Promise<Record<string, Uint8Array>> {
  const files: Record<string, Uint8Array> = {};
  const url = pathToFileURL(join(stage, "print.html")).href;
  for (const language of quiz.languages) {
    for (const size of paperSizes(quiz.letter)) {
      for (const { name, variant, wide } of PAPER_FILES) {
        const { width, height, margin } = PAPERS[size];
        const paper = wide ? { width: height, height: width, margin } : { width, height, margin };
        await page.open(url, {
          width: Math.round((paper.width - 2 * margin) * PIXELS_PER_MM),
          height: Math.round((paper.height - 2 * margin) * PIXELS_PER_MM),
          media: "print",
        });
        await page.evaluate(drawing(quiz.text, language, variant));
        files[`print/${language}/${quiz.id}-${name}-${size}.pdf`] = stablePdf(await page.pdf(paper));
      }
    }
  }
  return files;
}
