/**
 * A theme on the page: one style element, the theme's own stylesheet and a few
 * attributes on the player's box. It never touches the quiz.
 */

import { backgroundFor, dressTheme, type Dressed } from "../../../../core/quiz/theme/dress";
import { folderOf, readTheme, themeFile, type ThemeSource } from "../../../../core/quiz/theme/source";
import { scopeRules, type ScopedRule } from "../../../../core/values/themeScope";

export interface ThemeRuntime {
  readonly label: string;
  readonly dressed: Dressed;
  /** Resolves when the stylesheet has loaded, or failed. */
  readonly ready: Promise<void>;
  /** Background images, already resolved, for the audit. */
  readonly images: readonly string[];
  /** Dress the player for this screen. */
  apply(root: HTMLElement, key: string, mood?: string | null): void;
  /** Take everything off the player again. */
  clear(root: HTMLElement): void;
  /** A moment the theme has a sound for. */
  play(moment: string): void;
  /** Remove the stylesheets, stop the music and drop blob URLs. */
  destroy(): void;
}

type Url = (path: string) => string;

const OWN = /^data-(themed|mood|look-|color-|icons)/;
const STILL = "data-pq-motion";

function addSheet(href: string): { link: HTMLLinkElement; ready: Promise<void> } {
  const link = document.createElement("link");
  const ready = new Promise<void>((settle) => {
    link.addEventListener(
      "load",
      () => {
        try {
          if (link.sheet !== null) scopeRules(link.sheet.cssRules as ArrayLike<ScopedRule>);
        } catch {
          // A page from disk may not read its own stylesheet.
        }
        settle();
      },
      { once: true },
    );
    link.addEventListener("error", () => settle(), { once: true });
  });
  link.rel = "stylesheet";
  link.href = href;
  link.dataset["pqTheme"] = "sheet";
  document.head.append(link);
  return { link, ready };
}

/** Sounds by moment. Music starts with the first one and loops. */
function player(dressed: Dressed) {
  let music: HTMLAudioElement | null = null;
  const start = (src: string, loop: boolean): HTMLAudioElement | null => {
    if (typeof Audio === "undefined") return null;
    const audio = new Audio(src);
    audio.loop = loop;
    audio.volume = dressed.volume;
    void audio.play()?.catch(() => undefined);
    return audio;
  };
  return {
    play(moment: string): void {
      const track = dressed.sounds["music"];
      if (music === null && track !== undefined) music = start(track, true);
      const src = dressed.sounds[moment];
      if (src !== undefined && moment !== "music") start(src, false);
    },
    stop(): void {
      music?.pause();
      music = null;
    },
  };
}

function outer(root: HTMLElement, name: string): string | null {
  return root.parentElement?.closest(`[${name}]`)?.getAttribute(name) ?? null;
}

function strip(root: HTMLElement): void {
  for (const { name } of [...root.attributes]) {
    if (OWN.test(name)) root.removeAttribute(name);
  }
  if (root.dataset["pqStill"] !== undefined) {
    root.removeAttribute(STILL);
    delete root.dataset["pqStill"];
  }
  root.style.removeProperty("--pq-theme-image");
  root.style.removeProperty("--pq-theme-fade");
  if (root.getAttribute("style") === "") root.removeAttribute("style");
}

/** Dark, light and motion belong to the reader and the site. */
function dress(root: HTMLElement, dressed: Dressed, key: string, mood: string | null): void {
  strip(root);
  const contrast = outer(root, "data-pq-display") === "high-contrast";
  root.setAttribute("data-themed", contrast ? "contrast" : "on");
  const known = mood !== null && dressed.moods.includes(mood) ? mood : "";
  if (known !== "") root.setAttribute("data-mood", known);
  for (const [name, value] of Object.entries(dressed.attributes)) root.setAttribute(name, value);
  if (dressed.motion === "none" && outer(root, STILL) === null) {
    root.setAttribute(STILL, "still");
    root.dataset["pqStill"] = "";
  }
  const image = contrast ? null : backgroundFor(dressed.backgrounds[known] ?? [], key);
  if (image === null) return;
  root.style.setProperty("--pq-theme-image", `url("${image.replaceAll('"', "%22")}")`);
  // Less strength is a soft veil, which works on light and dark paper.
  if (dressed.strength === null) return;
  root.style.setProperty("--pq-theme-fade", String(Math.round((1 - dressed.strength) * 65) / 100));
}

function createRuntime(source: ThemeSource, url: Url, cleanups: readonly (() => void)[] = []): ThemeRuntime {
  const dressed = dressTheme(source, url);
  const style = document.createElement("style");
  style.dataset["pqTheme"] = "words";
  style.textContent = dressed.css;
  document.head.append(style);
  const sheet = dressed.sheet === null ? null : addSheet(dressed.sheet);
  const sounds = player(dressed);
  return {
    label: dressed.label,
    dressed,
    ready: sheet?.ready ?? Promise.resolve(),
    images: dressed.images,
    apply: (root, key, mood = null) => dress(root, dressed, key, mood),
    clear: strip,
    play: (moment) => sounds.play(moment),
    destroy() {
      sounds.stop();
      style.remove();
      sheet?.link.remove();
      for (const cleanup of cleanups) cleanup();
    },
  };
}

const against = (base: string): Url => (path) => new URL(path, base).href;

/** A `theme` value, as a full address. */
export function resolveThemeFolder(value: string, root?: string): string {
  const base = typeof document === "undefined" ? "http://localhost/" : document.baseURI;
  return new URL(themeFile(value, root), base).href;
}

async function fetchText(path: string): Promise<string | null> {
  try {
    const response = await fetch(path);
    return response.ok ? await response.text() : null;
  } catch {
    return null;
  }
}

/** A theme folder, a `.theme` file or a single stylesheet. */
export async function loadTheme(value: string): Promise<ThemeRuntime> {
  const file = resolveThemeFolder(value);
  const source = await readTheme(file, fetchText);
  if (source === null) throw new Error(`No theme at ${file}`);
  return createRuntime(source, against(source.files.at(-1) ?? file));
}

/** A theme the page already carries: a bundle writes it into `index.html`. */
export function themeFromText(text: string, folder: string): ThemeRuntime {
  const trimmed = text.trim();
  const source: ThemeSource = trimmed.startsWith("{")
    ? (JSON.parse(trimmed) as ThemeSource)
    : { texts: [trimmed], folders: [""], files: ["page.theme"] };
  const base = new URL(folder.endsWith("/") ? folder : `${folder}/`, document.baseURI);
  return createRuntime(source, against(base.href));
}

function normalize(path: string): string {
  const parts: string[] = [];
  for (const part of path.replaceAll("\\", "/").split("/")) {
    if (part === "..") parts.pop();
    else if (part !== "" && part !== ".") parts.push(part);
  }
  return parts.join("/");
}

/** The theme named like its folder, or else the first that nobody extends. */
function mainTheme(paths: readonly string[]): string | undefined {
  const themes = paths.filter((path) => path.endsWith(".theme"));
  const named = themes.find((path) => {
    const parts = path.split("/");
    return parts.at(-1) === `${parts.at(-2)}.theme`;
  });
  return named ?? themes.find((path) => !path.endsWith("base.theme")) ?? themes[0];
}

/** A folder picked with `<input type="file" webkitdirectory>`. */
export async function themeFromFiles(files: readonly File[]): Promise<ThemeRuntime> {
  const found = new Map(files.map((file) => [normalize(file.webkitRelativePath || file.name), file]));
  const paths = [...found.keys()];
  const main = mainTheme(paths) ?? paths.find((path) => path.endsWith(".css"));
  if (main === undefined) throw new Error("No .theme or .css file in that folder");
  const source = await readTheme(main, async (path) => (await found.get(path)?.text()) ?? null);
  if (source === null) throw new Error(`Could not read ${main}`);
  const urls = new Map<string, string>();
  for (const [path, file] of found) urls.set(path, URL.createObjectURL(file));
  const url: Url = (path) => urls.get(normalize(`${folderOf(main)}${path}`)) ?? path;
  return createRuntime(
    source,
    url,
    [...urls.values()].map((one) => () => URL.revokeObjectURL(one)),
  );
}
