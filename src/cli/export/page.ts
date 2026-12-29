/** `index.html`: the quiz, ready to open with a double click. */

export function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** Text inside a script tag may not close it. */
const inScript = (text: string) => text.replaceAll("</script", "<\\/script");

export interface PageFacts {
  readonly title: string;
  readonly language: string;
  readonly text: string;
  /** A theme's settings, and its folder seen from `source/`. */
  readonly theme: { readonly folder: string; readonly settings: string } | null;
}

/**
 * The base is `source/`, so media are found where the source file says they
 * are. Theme settings travel in the page: a page from disk cannot fetch them.
 */
export function indexPage({ title, language, text, theme }: PageFacts): string {
  const settings =
    theme === null
      ? ""
      : `<script id="quiz-theme" type="text/plain" data-folder="${escapeHtml(theme.folder)}">\n${inScript(theme.settings)}\n</script>\n`;
  return `<!doctype html>
<html lang="${escapeHtml(language)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<base href="source/">
<style>html,body{margin:0;height:100%}</style>
</head>
<body>
<script id="quiz-text" type="text/plain">
${inScript(text)}
</script>
${settings}<script src="../pq-trivia.js"></script>
</body>
</html>
`;
}
