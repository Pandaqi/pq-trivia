/** A quiz is plain text: a Markdown or .txt file works everywhere a .quiz file does. */

import { expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readBank, resolveTargets } from "../../src/cli/lib";
import { findQuizFiles } from "../../src/ui/platform/browser/source";

function folder(names: readonly string[]): string {
  const path = mkdtempSync(join(tmpdir(), "pq-text-"));
  for (const name of names) writeFileSync(join(path, name), "# A\n\n### Q?\nanswers => x\n");
  return path;
}

const names = (files: readonly string[]) => files.map((file) => file.split(/[\\/]/).at(-1)).sort();

test("the commands take a .md, .markdown, .txt or .text file", async () => {
  const path = folder(["a.md", "b.txt", "c.markdown", "d.text"]);
  try {
    const found = await resolveTargets(["a.md", "b.txt", "c.markdown", "d.text"].map((name) => join(path, name)));
    expect(found.problems).toEqual([]);
    expect(found.files).toHaveLength(4);
  } finally {
    rmSync(path, { recursive: true, force: true });
  }
});

test("a folder gives its .quiz files, else its plain text without the readme", async () => {
  const plain = folder(["README.md", "one.md", "two.txt"]);
  const own = folder(["one.quiz", "notes.md"]);
  try {
    expect(names((await resolveTargets([plain])).files)).toEqual(["one.md", "two.txt"]);
    expect(names((await resolveTargets([own])).files)).toEqual(["one.quiz"]);
    expect([...(await readBank(join(plain, "one.md"))).keys()]).toContain("two.txt");
  } finally {
    rmSync(plain, { recursive: true, force: true });
    rmSync(own, { recursive: true, force: true });
  }
});

test("a numbered pattern without an extension also finds text files", async () => {
  const read = async (url: string) => {
    if (url === "q0.md" || url === "q1.txt") return "# A";
    throw new Error("missing");
  };
  const found = await findQuizFiles({ questions: ["q*"] }, read);
  expect(found.map((file) => file.name)).toEqual(["q0.md", "q1.txt"]);
});
