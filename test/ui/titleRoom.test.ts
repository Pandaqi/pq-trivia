import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const css = readFileSync(join(import.meta.dir, "../../src/themes/paper.base.css"), "utf8");

test("a long question title shrinks with its column and the window, so the answers stay in view", () => {
  expect(css).toMatch(/\.pq-split-left\s*\{[^}]*container-type:\s*inline-size/);
  expect(css).toMatch(/\.pq-screen-question \.pq-title\s*\{[^}]*min\([^;]*--pq-title-size[^;]*cqi[^;]*vh/);
});
