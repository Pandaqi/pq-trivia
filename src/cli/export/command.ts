/**
 * `export`: the finished bundle. The store sells it and the sites accept it.
 *
 * Everything is made in a temporary folder first. The pictures and PDFs are
 * taken from that folder, and only then is the bundle written.
 */

import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { VERSION } from "../../core/version";
import { findBrowser, withBrowser } from "../browser";
import type { Flags } from "../lib";
import { signPack } from "../sign";
import { BundleProblem, collect, type Files, type Work } from "./files";
import { pictureFiles, posterPage } from "./pictures";
import { printFiles, printPage } from "./print";
import { shrunk } from "./shrink";
import { zipOf } from "./zip";

export interface Exported {
  readonly code: 0 | 2;
  readonly text: string;
  readonly data: { folder: string; zip?: string; files: string[] } | null;
}

const bytes = (text: string) => new TextEncoder().encode(text);
const refuse = (text: string): Exported => ({ code: 2, text, data: null });

const NO_BROWSER = [
  "What: no Chrome or Edge found.",
  "Why: export uses it, headless, to make the pictures and the PDFs.",
  "How: install one of them, or set PQ_BROWSER to the full path of the program.",
].join("\n");

async function writeAll(folder: string, files: Files): Promise<void> {
  for (const [path, content] of Object.entries(files)) {
    await mkdir(dirname(join(folder, path)), { recursive: true });
    await writeFile(join(folder, path), content);
  }
}

/** A folder we may replace: not there, or an earlier bundle of this work. */
async function replaceable(folder: string, id: string): Promise<boolean> {
  if ((await stat(folder).catch(() => null)) === null) return true;
  const manifest = await readFile(join(folder, "bundle.json"), "utf8").catch(() => "{}");
  return (JSON.parse(manifest) as { id?: string }).id === id;
}

/** Pictures and PDFs, taken from a staging folder. */
async function rendered(program: string, work: Work, site: boolean, letter: boolean): Promise<Files> {
  const stage = await mkdtemp(join(tmpdir(), "pq-stage-"));
  const { info, quiz, theme, themeFolder, text } = work;
  const poster = {
    title: info.title,
    summary: info.summary,
    language: info.languages[0] ?? "en",
    quiz,
    theme,
    themeFolder,
  };
  try {
    await writeAll(stage, {
      ...work.files,
      "print.html": bytes(printPage(theme === null ? null : { folder: `../${themeFolder}`, settings: JSON.stringify(theme) })),
      "thumbnail.html": bytes(posterPage(poster, false)),
      "banner.html": bytes(posterPage(poster, true)),
    });
    return await withBrowser(program, async (page) => ({
      // The PDFs first: the pictures freeze the clock for every later page.
      ...(site ? {} : await printFiles(page, stage, { id: info.id, text, languages: info.languages, letter })),
      ...(await pictureFiles(page, stage, poster)),
    }));
  } finally {
    await rm(stage, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }).catch(() => {});
  }
}

/** The passport. The site, the store and the catalogue read this and nothing else. */
function manifest({ info }: Work, files: readonly string[]): Uint8Array {
  const { id, title, summary, kind, languages, topics, audience, minutes, players, maker, ai } = info;
  const passport = {
    id,
    kind,
    title,
    summary,
    framework: "pq-trivia",
    version: VERSION,
    languages,
    topics,
    audience,
    minutes,
    players,
    maker,
    ai,
    access: "full",
    files,
  };
  return bytes(`${JSON.stringify(passport, null, 2)}\n`);
}

/** `--site` leaves out the engine and the print files: a site has its own. */
function kept(files: Files, site: boolean): Files {
  const engine = /^(pq-trivia\.js|pq-qr\.min\.js|print\/)/;
  return Object.fromEntries(Object.entries(files).filter(([path]) => !site || !engine.test(path)));
}

async function complete(work: Work, files: Files, flags: Flags): Promise<Files> {
  const key = flags["key"];
  const names = [...Object.keys(files), ...(typeof key === "string" ? ["signature.json"] : [])].sort();
  const all: Files = { ...files, "bundle.json": manifest(work, names) };
  if (typeof key === "string") {
    const signature = signPack(all, await readFile(resolve(key), "utf8"));
    all["signature.json"] = bytes(`${JSON.stringify(signature, null, 2)}\n`);
  }
  return all;
}

export async function exportCommand(file: string, flags: Flags): Promise<Exported> {
  const out = typeof flags["out"] === "string" ? flags["out"] : ".";
  const seed = typeof flags["seed"] === "string" ? flags["seed"] : undefined;
  const site = flags["site"] === true;
  try {
    let work = await collect(resolve(file), seed);
    const folder = resolve(out, work.info.id);
    if (!(await replaceable(folder, work.info.id))) {
      return refuse(`${folder} holds something else. Export does not overwrite it.`);
    }
    const program = findBrowser();
    if (program === null) return refuse(NO_BROWSER);
    work = { ...work, files: await shrunk(program, work.files) };
    const made = await rendered(program, work, site, flags["letter"] === true);
    const files = await complete(work, kept({ ...work.files, ...made }, site), flags);
    await rm(folder, { recursive: true, force: true });
    await writeAll(folder, files);
    const zip = flags["zip"] === true ? `${folder}.zip` : undefined;
    if (zip !== undefined) {
      const inside = Object.entries(files).map(([path, data]) => [`${work.info.id}/${path}`, data]);
      await writeFile(zip, zipOf(Object.fromEntries(inside)));
    }
    return {
      code: 0,
      text: `Made ${folder}${zip === undefined ? "" : ` and ${zip}`}`,
      data: { folder, ...(zip === undefined ? {} : { zip }), files: Object.keys(files).sort() },
    };
  } catch (error) {
    if (error instanceof BundleProblem) return refuse(error.message);
    return refuse(`What: export stopped.\nWhy: ${error instanceof Error ? error.message : String(error)}\nHow: fix that and run it again.`);
  }
}
