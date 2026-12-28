/** An old file must not pass, and must never be rewritten into a mess. */

import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CLI = join(import.meta.dir, "..", "..", "src", "cli", "index.ts");
const OLD = "Title => Old\n\nQuestion => Which band?\nAnswers => Queen\n";

test("format leaves a file in the old form alone, and check refuses it", () => {
  const folder = mkdtempSync(join(tmpdir(), "pq-old-"));
  const file = join(folder, "old.trivia");
  writeFileSync(file, OLD, "utf8");
  try {
    const run = (args: string[]) =>
      spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
    expect(run(["format", file, "--write"]).status).toBe(1);
    expect(readFileSync(file, "utf8")).toBe(OLD);
    expect(run(["check", file]).status).toBe(1);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
