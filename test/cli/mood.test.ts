/** A question asks for a `mood`. There are no colour schemes any more. */

import { quiz } from "@thewaywardmelody/wayward-syntax/quiz";
import { describe, expect, test } from "bun:test";
import { isInStep } from "../../scripts/vendorSyntax";
import {
  detectHeadingStyle,
  HeadingStyle,
} from "../../tools/convert/headings";

describe("mood", () => {
  test("is what the schema knows", () => {
    const keys = Object.keys(quiz.parts["*"]!.keys);
    expect(keys).toContain("mood");
    expect(keys).not.toContain("color-scheme");
  });

  test("the vendored parser is the current one", async () => {
    expect(await isInStep()).toBe(true);
  });

  test("as a block under a question marks an old file", () => {
    const old = "# Round\n\n## A question?\n\n### Mood\nnight\n";
    expect(detectHeadingStyle(old)).toBe(HeadingStyle.Legacy);
  });
});
