// @ts-nocheck
import { closest, keys } from "../../core/keys.ts";
import { problem } from "../../core/text.ts";
import type { Keys, Node, Part, Problem, Schema } from "../../core/types.ts";
import { OPEN, part, schema } from "../schemas/common.ts";
import { checkContrast, MARKS } from "./contrast.ts";
import type { Look, ThingLook } from "./types.ts";

const choice = (choices: string[], help: string) => ({ is: "choice" as const, help, choices });

const colors = keys("color", `paper surface raised ink muted line accent accent-ink second good bad focus ${MARKS.join(" ")}`, "The * colour");

const art: Keys = {
  ...keys("list", "background pattern frame divider emblem cover", "The * pictures"),
  ...keys("number", "background-strength", "The *"),
};

const colorPart = part("settings", colors, { check: checkContrast });

const SHARED: Schema["parts"] = {
  colors: colorPart,
  dark: colorPart,
  mood: part("settings", { ...colors, ...art }, { many: true, check: checkContrast }),
  fonts: part("settings", keys("pairs", "heading body label code hand", "The * font and its files")),
  shape: part("settings", {
    ...keys("text", "corner line space scale", "The * size"),
    edge: choice(["smooth", "torn", "stars", "cut"], "How edges are drawn"),
    shadow: choice(["none", "soft", "hard"], "How things cast shadows"),
  }),
  art: part("settings", art),
  icons: part("settings", { ...keys("text", "right wrong hint time next lock", "The * icon"), ...OPEN }),
  sound: part("settings", { ...keys("text", "right wrong finish click music music-volume", "The * sound"), ...OPEN }),
  feel: part("settings", {
    motion: choice(["none", "calm", "lively"], "How much moves"),
    ...keys("text", "speed reveal celebrate", "The *"),
  }),
};

const meant = (line: number, what: string, raw: string, known: string[]): Problem => {
  const near = closest(raw, known);
  return problem(line, `No ${what} is called "${raw}"`, near ? `Did you mean "${near}"?` : `Use one of: ${known.join(", ")}`, "warning");
};

const sized = ([least, most]: [number, number]) => (node: Node) =>
  node.settings
    .filter((s) => s.key === "size" && !(Number(s.value) >= least && Number(s.value) <= most))
    .map((s) => problem(s.line, `The size ${s.value} is outside ${least} to ${most}`, `Write a number from ${least} to ${most}`));

function thing(name: string, own: ThingLook): Part {
  return part(
    "settings",
    {
      ...(own.look && { look: choice(own.look, `How a ${name} is drawn`) }),
      ...(own.icon && keys("text", "icon", "The *")),
      ...(own.color && keys("color", "color", "The *")),
      ...(own.size && keys("number", "size", "The *")),
    },
    own.size && { check: sized(own.size) },
  );
}

function tool(look: Look): Part {
  const things = Object.entries(look.things ?? {}).map(([name, own]) => [name, thing(name, own)] as const);
  const names = things.map(([name]) => name);
  return part(
    "settings",
    Object.fromEntries(Object.entries(look.settings ?? {}).map(([name, list]) => [name, choice(list, `The ${name}`)])),
    {
      inside: part("settings", {}, {
        kinds: Object.fromEntries(things),
        check: (node) => (node.kind ? [] : [meant(node.line, "thing", node.name, names)]),
      }),
    },
  );
}

export function themeSchema(look?: Look): Schema {
  const known: Schema["parts"] = { ...SHARED, ...(look && { [look.tool]: tool(look) }) };
  const names = Object.keys(known);
  const other = part("settings", OPEN, {
    many: true,
    inside: part("settings", OPEN),
    check: (node) => (node.level === 2 && closest(node.name, names) ? [meant(node.line, "part", node.name, names)] : []),
  });
  const head: Keys = keys("text", "extends css code", "The * file");
  return schema("theme", ".theme", head, { ...known, "*": other });
}
