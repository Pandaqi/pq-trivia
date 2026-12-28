/** Writes `name.quiz` next to each old file. The old file stays. */

import { readFile, writeFile } from "node:fs/promises";
import { convert } from "./convert";
import { migrateHeadings } from "./headings";

const v2 = process.argv.includes("--v2");
const files = process.argv.slice(2).filter((arg) => arg !== "--v2");
if (files.length === 0) {
  console.log("Use: bun run tools/convert/cli.ts [--v2] <file.trivia...>");
  process.exit(2);
}
for (const file of files) {
  const out = file.replace(/(\.\w+)?$/, ".quiz");
  const text = await readFile(file, "utf8");
  await writeFile(out, convert(v2 ? migrateHeadings(text, { force: true }) : text));
  console.log(`${file} -> ${out}`);
}
