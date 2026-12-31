/**
 * No screen or printout needs more than 1920 pixels on a side. Larger pictures
 * are small files but gigabytes of memory once the browser unpacks them.
 */

import { withBrowser } from "../browser";
import type { Files } from "./files";

export const LONGEST = 1920;
/** Per browser session, so a quiz full of large pictures stays within its deadline. */
const BATCH = 8;

const TYPES: Readonly<Record<string, string>> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp" };

export interface Size {
  readonly width: number;
  readonly height: number;
}

/** From the header of a PNG, JPEG or WebP. Null for anything else, and for animations. */
export function sizeOf(data: Uint8Array): Size | null {
  const bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  if (bytes.length < 30) return null;
  if (bytes.readUInt32BE(0) === 0x89504e47) return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  if (bytes.toString("ascii", 8, 12) === "WEBP") {
    const kind = bytes.toString("ascii", 12, 16);
    if (kind === "VP8X") return bytes[20]! & 2 ? null : { width: bytes.readUIntLE(24, 3) + 1, height: bytes.readUIntLE(27, 3) + 1 };
    if (kind === "VP8 ") return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
    const bits = bytes.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (bytes.readUInt16BE(0) !== 0xffd8) return null;
  for (let at = 2; at + 9 < bytes.length; at += 2 + bytes.readUInt16BE(at + 2)) {
    const marker = bytes[at + 1]!;
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { width: bytes.readUInt16BE(at + 7), height: bytes.readUInt16BE(at + 5) };
    }
  }
  return null;
}

const smaller = (url: string, type: string) => `(async () => {
  const image = new Image();
  image.src = ${JSON.stringify(url)};
  await image.decode();
  const scale = ${LONGEST} / Math.max(image.naturalWidth, image.naturalHeight);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL(${JSON.stringify(type)}, 0.85);
})()`;

/** The files with every oversized picture scaled down, under the same name. */
export async function shrunk(program: string, files: Files): Promise<Files> {
  const large = Object.keys(files).filter((path) => {
    const size = TYPES[path.split(".").at(-1)!.toLowerCase()] ? sizeOf(files[path]!) : null;
    return size !== null && Math.max(size.width, size.height) > LONGEST;
  });
  const result: Files = { ...files };
  for (let at = 0; at < large.length; at += BATCH) {
    await withBrowser(program, async (page) => {
      for (const path of large.slice(at, at + BATCH)) {
        const type = TYPES[path.split(".").at(-1)!.toLowerCase()]!;
        const url = `data:${type};base64,${Buffer.from(files[path]!).toString("base64")}`;
        const made = await page.evaluate<string>(smaller(url, type));
        result[path] = Buffer.from(made.slice(made.indexOf(",") + 1), "base64");
      }
    });
  }
  return result;
}
