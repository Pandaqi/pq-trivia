/** The pieces of a bundle that need no browser. */

import { describe, expect, test } from "bun:test";
import { inflateRawSync } from "node:zlib";
import { paperSizes, stablePdf } from "../../src/cli/export/print";
import { zipOf } from "../../src/cli/export/zip";
import { FREEZE } from "../../src/cli/export/pictures";

const bytes = (text: string) => new TextEncoder().encode(text);

describe("the ZIP", () => {
  const files = {
    "b/two.txt": bytes("two two two two"),
    "a.txt": bytes("one"),
  };

  test("is the same whatever order the files come in", () => {
    const other = { "a.txt": files["a.txt"], "b/two.txt": files["b/two.txt"] };
    expect(zipOf(files)).toEqual(zipOf(other));
    expect(Buffer.from(zipOf(files)).toString("ascii", 0, 2)).toBe("PK");
  });

  test("can be unpacked", () => {
    const zip = Buffer.from(zipOf(files));
    // The first entry is `a.txt`: header, name, then the packed bytes.
    const packed = zip.readUInt32LE(18);
    const start = 30 + zip.readUInt16LE(26);
    expect(zip.toString("utf8", 30, start)).toBe("a.txt");
    expect(inflateRawSync(zip.subarray(start, start + packed)).toString()).toBe(
      "one",
    );
  });
});

describe("print", () => {
  test("English gets both paper sizes, other languages A4", () => {
    expect(paperSizes("en")).toEqual(["a4", "letter"]);
    expect(paperSizes("nl")).toEqual(["a4"]);
  });

  test("dates and ids never differ between two runs", () => {
    const pdf = (date: string, id: string) =>
      bytes(
        `%PDF-1.4\n<< /CreationDate (D:${date}+00'00') /ModDate (D:${date}+00'00') >>\n/ID [<${id}> <${id}>]\n`,
      );
    const first = stablePdf(pdf("20260101120000", "0AF1"));
    expect(first).toEqual(stablePdf(pdf("20270202130000", "9BC2")));
    expect(first.length).toBe(pdf("20260101120000", "0AF1").length);
  });
});

describe("product pictures show the quiz, not its controls for hosts", () => {
  test("live rooms and the file picker stay out of the shot", () => {
    for (const part of [
      ".pq-live-actions",
      ".pq-insert",
      ".pq-settings-toggle",
    ]) {
      expect(FREEZE).toContain(part);
    }
    expect(FREEZE).toContain("display:none");
  });
});
