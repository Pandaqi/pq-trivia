// @ts-nocheck
import { closest, findKey } from "../../core/keys.ts";
import { parse } from "../../core/parse.ts";
import { problem, split, unescape } from "../../core/text.ts";
import type { Key, Node, Schema } from "../../core/types.ts";
import { layer, palette, type Entries, type Entry } from "./palette.ts";
import { safeColor, safeFile, safeLength, safeWord } from "./safe.ts";
import { themeSchema } from "./schema.ts";
import type { Display, Font, Found, Look, Theme, Thing } from "./types.ts";

export interface Options {
  look?: Look;
  display?: Display;
  mood?: string;
  folders?: string[];
}

type Sections = Record<string, Entries>;

const SHAPE = { corner: "8px", line: "1px", edge: "smooth", shadow: "soft", space: "1rem", scale: "1.2" };
const FEEL = { motion: "calm", speed: "1", reveal: "fade", celebrate: "none" };
const FAMILY = "system-ui, sans-serif";

function gather(into: Sections, id: string, node: Node, source: number) {
  const out = (into[id] ??= {});
  const seen = new Set<string>();
  for (const { key, value, line } of node.settings) {
    const joined = seen.has(key) && /^(art|fonts|mood)/.test(id) ? `${out[key]!.value} | ${value}` : value;
    out[key] = { value: joined, line, source };
    seen.add(key);
  }
}

function read(texts: string[], schema: Schema, problems: Found[]) {
  const sections: Sections = {};
  let name = "";
  texts.forEach((text, source) => {
    const { tree, problems: found } = parse(text, schema);
    problems.push(...found.map((p) => ({ ...p, source })));
    name = tree.name || name;
    gather(sections, "", tree, source);
    for (const node of tree.nodes) {
      const id = node.kind === "mood" ? `mood:${node.name}` : node.kind;
      gather(sections, id, node, source);
      for (const child of node.nodes) gather(sections, `${id}/${child.kind}`, child, source);
    }
  });
  return { sections, name };
}

const map = <T>(entries: Entries, value: (entry: Entry, key: string) => T): Record<string, T> =>
  Object.fromEntries(Object.entries(entries).map(([key, entry]) => [key, value(entry, key)]));

const flat = (entries: Entries) => map(entries, (entry) => unescape(entry.value));

function fits(key: Key, value: string, id: string, setting: string): boolean {
  if (id === "fonts" || key.is === "list") return true;
  if (key.is === "choice") return key.choices!.includes(value.toLowerCase());
  if (key.is === "color") return safeColor(value);
  if (key.is === "number") return !isNaN(Number(value));
  if (id === "shape") return safeLength(value);
  return id === "feel" || setting === "music-volume" ? safeWord(value) : safeFile(value);
}

function meant(p: Found): Found {
  const found = /^"(.*)" is not one of the choices$/.exec(p.why)?.[1];
  const word = found && closest(found, p.fix.slice(p.fix.indexOf(":") + 1).split(",").map((w) => w.trim()));
  return word ? { ...p, fix: `Did you mean "${word}"? ${p.fix}` } : p;
}

function reader(sections: Sections, folders: string[], problems: Found[]) {
  const bad = (entry: Entry, why: string, fix: string) => {
    if (!problems.some((p) => p.line === entry.line && p.source === entry.source))
      problems.push({ ...problem(entry.line, why, fix), source: entry.source });
  };
  const take = (id: string, keys: Record<string, Key>): Entries => {
    const out: Entries = {};
    for (const [setting, entry] of Object.entries(sections[id] ?? {})) {
      const key = findKey(keys, setting)?.[1];
      if (!key) continue;
      if (fits(key, entry.value, id, setting)) out[setting] = entry;
      else bad(entry, `"${entry.value}" cannot be used here`, "See the reference page");
    }
    return out;
  };
  const place = (entry: Entry, file = entry.value) => {
    if (!safeFile(file)) {
      bad(entry, `"${file}" is not a file next to the theme`, "Use a relative path, nothing from the network");
      return "";
    }
    const folder = folders[entry.source];
    return folder && !file.startsWith("/") ? `${folder}/${file}` : file;
  };
  return { take, place };
}

type Place = ReturnType<typeof reader>["place"];

function font(entry: Entry, place: Place): Font {
  const [first = [], ...more] = split(entry.value, "|").map((item) => split(item, "::").map(unescape));
  const [family = "", file] = first;
  const files = [...(file ? [[file, ""]] : []), ...more];
  return {
    family,
    files: files.map(([path, style = ""]) => ({ file: place(entry, path!), style })).filter((f) => f.file),
  };
}

function fontsOf(written: Entries, place: Place): Record<string, Font> {
  const body = written.body ? font(written.body, place) : { family: FAMILY, files: [] };
  return {
    heading: body,
    label: body,
    code: { family: "ui-monospace, monospace", files: [] },
    hand: { family: "cursive", files: [] },
    ...map(written, (entry) => font(entry, place)),
    body,
  };
}

function thingsOf(look: Look | undefined, schema: Schema, { take, place }: ReturnType<typeof reader>) {
  const things: Record<string, Thing> = {};
  if (!look) return things;
  for (const [kind, def] of Object.entries(schema.parts[look.tool]!.inside!.kinds!)) {
    const own = take(`${look.tool}/${kind}`, def.keys);
    const made: Thing = flat(own);
    if (own.icon) made.icon = place(own.icon);
    const [least, most] = look.things![kind]!.size ?? [0, 0];
    const size = Number(own.size?.value);
    delete made.size;
    if (size >= least && size <= most) made.size = size;
    if (Object.keys(made).length) things[kind] = made;
  }
  return things;
}

export function resolveTheme(texts: string[], options: Options = {}): Theme {
  const { look, display = "light", mood, folders = [] } = options;
  const schema = themeSchema(look);
  const problems: Found[] = [];
  const { sections, name } = read(texts, schema, problems);
  const tools = reader(sections, folders, problems);
  const { take, place } = tools;
  const shared = (id: string) => take(id, schema.parts[id]!.keys);
  const files = (entries: Entries) => map(entries, (entry, key) => (key === "music-volume" ? entry.value : place(entry)));

  const moodId = `mood:${mood}`;
  if (mood && !sections[moodId]) {
    const moods = Object.keys(sections).filter((id) => /^mood:[^/]*$/.test(id)).map((id) => id.slice(5));
    const near = closest(mood, moods);
    problems.push({ ...problem(1, `No mood is called "${mood}"`, near ? `Did you mean "${near}"?` : "Add ## mood: and its name", "warning"), source: 0 });
  }
  const moodAll = mood && sections[moodId] ? take(moodId, schema.parts.mood!.keys) : {};
  const colorKeys = schema.parts.colors!.keys;
  const moodPart = (colored: boolean) => Object.fromEntries(Object.entries(moodAll).filter(([key]) => !!colorKeys[key] === colored));
  const given = layer(shared("colors"), shared("dark"), moodPart(true), display);

  const pictures: Entries = { ...shared("art"), ...moodPart(false) };
  if (display === "high-contrast") for (const key of ["background", "background-strength", "pattern"]) delete pictures[key];
  const art = map(pictures, (entry, key) =>
    split(entry.value, "|")
      .filter(Boolean)
      .map(unescape)
      .map((file) => (key === "background-strength" ? file : place(entry, file)))
      .filter(Boolean),
  );

  const written = shared("fonts");
  const fonts = fontsOf(written, place);
  const shape = shared("shape");
  const icons = files(shared("icons"));
  const sound = files(shared("sound"));
  const feel = { ...FEEL, ...flat(shared("feel")) };
  const settings = look ? flat(take(look.tool, schema.parts[look.tool]!.keys)) : {};
  const things = thingsOf(look, schema, tools);
  const head = take("", schema.head);
  const extra = { ...(head.css && { css: place(head.css) }), ...(head.code && { code: place(head.code) }) };
  const colors = palette(given, display, problems);
  const unique = new Map(problems.map((p) => [`${p.source}:${p.line}:${p.why}`, meant(p)]));

  return {
    name,
    display,
    colors,
    fonts,
    shape: { ...SHAPE, ...flat(shape) },
    art,
    icons,
    sound,
    feel,
    settings,
    things,
    ...extra,
    written: [
      ...(Object.keys(given).length ? ["colors"] : []),
      ...Object.keys(written).map((key) => `fonts.${key}`),
      ...Object.keys(shape).map((key) => `shape.${key}`),
    ],
    problems: [...unique.values()],
  };
}
