/**
 * Copies the family parser into this repo, so it builds on its own.
 *
 *   bun run scripts/vendorSyntax.ts [--check]
 *
 * `wayward-syntax` is not on npm yet. Change it in the ecosystem folder, never
 * here, then run this. Without the ecosystem folder there is nothing to do.
 */

import { cp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "..");
const SOURCE = join(ROOT, "..", "..", "ecosystem", "wayward-syntax");
const TARGET = join(ROOT, "vendor", "wayward-syntax");
const WHAT = ["src", "package.json", "README.md"];
/** The ecosystem checks the parser under its own settings, not under ours. */
const MARK = "// @ts-nocheck\n";

async function contents(folder: string): Promise<string> {
  const files = (
    await readdir(folder, { recursive: true, withFileTypes: true })
  )
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(folder.length))
    .filter((file) => /^[\\/](src[\\/]|package\.json|README\.md)/.test(file))
    .sort();
  const texts = await Promise.all(
    files.map(async (file) => {
      const text = await readFile(join(folder, file), "utf8");
      return `${file}\n${text.replaceAll("\r\n", "\n").replace(MARK, "")}`;
    }),
  );
  return texts.join("\n");
}

export async function isInStep(): Promise<boolean> {
  return !existsSync(SOURCE) || (await contents(SOURCE)) === (await contents(TARGET));
}

async function copy(): Promise<void> {
  await rm(TARGET, { recursive: true, force: true });
  for (const name of WHAT) {
    await cp(join(SOURCE, name), join(TARGET, name), { recursive: true });
  }
  for (const file of new Bun.Glob("src/**/*.ts").scanSync(TARGET)) {
    const path = join(TARGET, file);
    await writeFile(path, MARK + (await readFile(path, "utf8")));
  }
}

if (import.meta.main) {
  if (process.argv.includes("--check")) {
    const good = await isInStep();
    console.log(good ? "vendor/wayward-syntax is in step." : "Run: bun run scripts/vendorSyntax.ts");
    process.exit(good ? 0 : 1);
  }
  if (!existsSync(SOURCE)) process.exit(0);
  await copy();
  // The installed copy is a copy: keep it in step too.
  const installed = join(ROOT, "node_modules", "@thewaywardmelody", "wayward-syntax");
  if (existsSync(installed)) await cp(TARGET, installed, { recursive: true, force: true });
}
