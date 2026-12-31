import { expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("an old Windows (ANSI) file keeps its accented letters", () => {
  const folder = mkdtempSync(join(tmpdir(), "ansi-"));
  const run = (entry: string, ...args: string[]) => Bun.spawnSync(["bun", join(import.meta.dir, "..", entry), ...args], { cwd: folder, env: { ...process.env, PQ_BROWSER: "none" } });
  const ansi = (text: string) => Buffer.from(text, "latin1");
  try {
    run("src/cli/index.ts", "new", "a");
    writeFileSync(join(folder, "a.quiz"), ansi(readFileSync(join(folder, "a.quiz"), "utf8").replace("?", " in het café?")));
    expect(run("src/cli/index.ts", "format", "a.quiz", "--write").exitCode).toBe(0);
    expect(readFileSync(join(folder, "a.quiz"), "utf8")).toContain("in het café?");
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}, 120_000);
