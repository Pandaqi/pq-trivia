// @ts-nocheck
import { quote, safeColor, safeFile, safeLength, safeWord } from "./safe.ts";
import type { Font, Theme } from "./types.ts";

const GENERIC = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|math|ui-[a-z-]+)$/;

const SHADOWS: Record<string, string> = {
  none: "none",
  soft: "0 .15em .8em rgb(0 0 0/.18)",
  hard: ".25em .25em 0 var(--theme-ink)",
};

const families = (family: string) =>
  family.split(",").map((name) => name.replace(/[^\p{L}\p{N} _-]/gu, "").trim()).filter(Boolean);

const stack = (family: string) => families(family).map((name) => (GENERIC.test(name) ? name : quote(name))).join(",");

const link = (path: string, url: (path: string) => string) => (safeFile(path) ? `url(${quote(url(path))})` : "");

function faces(font: Font, url: (path: string) => string): string[] {
  const [first] = families(font.family);
  return font.files.flatMap(({ file, style }) => {
    const source = link(file, url);
    if (!first || !source) return [];
    const weight = style === "bold" ? "bold" : "normal";
    const slant = style === "italic" ? "italic" : "normal";
    return [`@font-face{font-family:${quote(first)};src:${source};font-weight:${weight};font-style:${slant};font-display:swap}`];
  });
}

function shape(name: string, value: string): string {
  if (name === "shadow") return SHADOWS[value] ?? "";
  const fine = name === "edge" ? safeWord(value) : safeLength(value);
  return fine ? value : "";
}

export function toCss(theme: Theme, url: (path: string) => string): string {
  const rules: string[] = [];
  const out: string[] = [];
  const set = (name: string, value: string) => safeWord(name) && value && out.push(`--theme-${name}:${value};`);
  const has = (id: string) => theme.written.includes(id);

  if (has("colors"))
    for (const [name, value] of Object.entries(theme.colors)) set(name, safeColor(value) ? value : "");

  for (const [role, font] of Object.entries(theme.fonts)) {
    if (!has(`fonts.${role}`)) continue;
    set(`font-${role}`, stack(font.family));
    rules.push(...faces(font, url));
  }

  for (const [name, value] of Object.entries(theme.shape))
    if (has(`shape.${name}`)) set(name === "line" ? "line-width" : name, shape(name, value));

  for (const [name, list] of Object.entries(theme.art))
    if (name === "background-strength") set(name, safeLength(list[0] ?? "") ? list[0]! : "");
    else set(name, list.map((path) => link(path, url)).filter(Boolean).join(","));

  for (const [name, path] of Object.entries(theme.icons)) set(`icon-${name}`, link(path, url));

  if (out.length) rules.push(`:where(:host,[data-themed]){${out.join("")}}`);
  return rules.join("\n");
}
