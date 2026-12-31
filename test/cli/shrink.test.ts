/** Oversized pictures make export crawl and a laptop freeze, so the bundle never carries them. */

import { describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deflateSync } from "node:zlib";
import { findBrowser } from "../../src/cli/browser";
import { sizeOf } from "../../src/cli/export/shrink";

/** A plain black PNG of any size: every row starts with filter 0. */
function png(width: number, height: number): Buffer {
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const [length, sum] = [Buffer.alloc(4), Buffer.alloc(4)];
    length.writeUInt32BE(data.length);
    sum.writeUInt32BE(Bun.hash.crc32(body));
    return Buffer.concat([length, body, sum]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head[8] = 8;
  const rows = deflateSync(Buffer.alloc((width + 1) * height));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", rows), chunk("IEND", Buffer.alloc(0))]);
}

test("reads the size from the header, without decoding", () => {
  expect(sizeOf(png(3000, 20))).toEqual({ width: 3000, height: 20 });
  expect(sizeOf(Buffer.from("not a picture"))).toBeNull();
});

describe.skipIf(findBrowser() === null)("export", () => {
  test("shrinks a picture wider than 1920 and leaves a small one alone", () => {
    const cwd = mkdtempSync(join(tmpdir(), "pq-shrink-"));
    try {
      writeFileSync(join(cwd, "a.quiz"), "# A\nid => a\nlanguage => nl\n\n### Q?\nanswers => x\nmedia => wide.png { alt=\"w\" }\n\n### R?\nanswers => y\nmedia => small.png { alt=\"s\" }\n");
      writeFileSync(join(cwd, "wide.png"), png(2600, 100));
      writeFileSync(join(cwd, "small.png"), png(100, 100));
      const cli = join(import.meta.dir, "..", "..", "src", "cli", "index.ts");
      const run = spawnSync(process.execPath, [cli, "export", "a.quiz"], { cwd, encoding: "utf8", timeout: 100_000 });
      expect(run.stderr).toBe("");
      expect(sizeOf(readFileSync(join(cwd, "a/source/wide.png")))).toEqual({ width: 1920, height: 74 });
      expect(readFileSync(join(cwd, "a/source/small.png"))).toEqual(Buffer.from(png(100, 100)));
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  }, 100_000);
});
