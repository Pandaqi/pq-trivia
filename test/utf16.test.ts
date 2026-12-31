import { expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("a UTF-16 quiz, as Windows PowerShell writes, reads like any other", () => {
  const folder = mkdtempSync(join(tmpdir(), "wide-"));
  const run = (...args: string[]) => Bun.spawnSync(["bun", join(import.meta.dir, "../src/cli/index.ts"), ...args], { cwd: folder }).stdout.toString();
  try {
    run("new", "plain");
    const text = readFileSync(join(folder, "plain.quiz"), "utf8");
    writeFileSync(join(folder, "wide.quiz"), Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(text, "utf16le")]));
    const said = (name: string) => JSON.parse(run("check", `${name}.quiz`, "--json"));
    expect(said("plain").data.questions).toBe(2);
    expect(said("wide")).toEqual(said("plain"));
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}, 60_000);
