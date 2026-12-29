/** A ZIP that is the same every time: sorted names, fixed dates. */

import { deflateRawSync } from "node:zlib";

/** 1 January 1980, the first day a ZIP knows. */
const DOS_DATE = 0x21;
const UTF8_NAMES = 0x0800;
const DEFLATE = 8;
const VERSION = 20;

function header(size: number, fields: readonly (readonly [number, number])[]): Buffer {
  const buffer = Buffer.alloc(size);
  let at = 0;
  for (const [value, bytes] of fields) {
    buffer.writeUIntLE(value, at, bytes);
    at += bytes;
  }
  return buffer;
}

export function zipOf(files: Readonly<Record<string, Uint8Array>>): Uint8Array {
  const entries: Buffer[] = [];
  const directory: Buffer[] = [];
  let offset = 0;
  for (const path of Object.keys(files).sort()) {
    const data = files[path]!;
    const name = Buffer.from(path, "utf8");
    const packed = deflateRawSync(data, { level: 9 });
    const facts = [
      [VERSION, 2], [UTF8_NAMES, 2], [DEFLATE, 2], [0, 2], [DOS_DATE, 2],
      [Bun.hash.crc32(data), 4], [packed.length, 4], [data.length, 4],
      [name.length, 2], [0, 2],
    ] as const;
    const local = header(30, [[0x04034b50, 4], ...facts]);
    const central = header(46, [
      [0x02014b50, 4], [VERSION, 2], ...facts,
      [0, 2], [0, 2], [0, 2], [0, 4], [offset, 4],
    ]);
    entries.push(local, name, packed);
    directory.push(central, name);
    offset += local.length + name.length + packed.length;
  }
  const count = directory.length / 2;
  const size = directory.reduce((total, part) => total + part.length, 0);
  const end = header(22, [
    [0x06054b50, 4], [0, 2], [0, 2], [count, 2], [count, 2], [size, 4], [offset, 4], [0, 2],
  ]);
  return Buffer.concat([...entries, ...directory, end]);
}
