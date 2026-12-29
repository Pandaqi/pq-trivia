/**
 * Canonical writer: an AST back to the family form.
 *
 * `parse(format(x))` gives the same model as `parse(x)`. That promise is what
 * lets the wizard, the CLI and the converter share one path.
 */

import type { AstAttribute, AstDocument, AstQuestion } from "./ast";
import {
  attributeOrder,
  findAttribute,
  HEADER_KEYS,
  isListAttribute,
} from "./attributeRegistry";
import { parse } from "./parser";

export interface FormatOptions {
  /** Write the head. Default true. */
  readonly header?: boolean;
}

interface Group {
  readonly key: string;
  readonly rawKey: string;
  readonly values: string[];
}

/** Model words that the family writes differently. */
const WORDS: Readonly<Record<string, string>> = {
  ID: "id",
  Author: "maker",
  Description: "summary",
  Explanation: "explain",
  Notes: "note",
  Hints: "hint",
  Sources: "source",
};

const ITEM_WORDS: Readonly<Record<string, string>> = {
  ...WORDS,
  Author: "author",
  Description: "description",
};

const kebab = (name: string): string =>
  name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

/** How a question setting is spelled in a file: `AlsoAccept` is `also-accept`. */
export const familyName = (key: string): string => ITEM_WORDS[key] ?? kebab(key);

function groupsOf(attributes: readonly AstAttribute[]): Group[] {
  const groups = new Map<string, Group>();
  for (const attribute of attributes) {
    if (attribute.inherited) {
      continue;
    }
    const group = groups.get(attribute.key) ?? {
      key: attribute.key,
      rawKey: attribute.rawKey,
      values: [],
    };
    group.values.push(...attribute.values);
    groups.set(attribute.key, group);
  }
  return [...groups.values()].sort(
    (a, b) => attributeOrder(a.key) - attributeOrder(b.key),
  );
}

/** A `|` inside a value stays part of it. Existing escapes stay as they are. */
const escapeList = (value: string): string =>
  value.replace(/\\.|\|/g, (found) => (found === "|" ? "\\|" : found));

function setting(key: string, value: string): string {
  if (!value.includes("\n")) {
    return `${key} => ${value}`;
  }
  const indented = value.split("\n").map((line) => (line ? `  ${line}` : ""));
  return `${key} =>\n${indented.join("\n")}`;
}

const joined = (values: readonly string[]): string =>
  values.map(escapeList).join(" | ");

/** Empty values split answers into groups: one line per group. */
function groupLines(values: readonly string[]): string[][] {
  const lines: string[][] = [[]];
  for (const value of values) {
    if (value.length === 0) {
      lines.push([]);
    } else {
      lines[lines.length - 1]!.push(value);
    }
  }
  return lines.filter((line) => line.length > 0);
}

function linesOf(
  group: Group,
  words: Readonly<Record<string, string>>,
  type: string,
): string[] {
  const known = findAttribute(group.key) !== undefined;
  const key =
    words[group.key] ?? (known || HEADER_KEYS.includes(group.key) ? kebab(group.key) : group.rawKey);
  const values = group.values.filter((value) => value.length > 0);
  if (values.length === 0) {
    return [];
  }
  if (group.key === "Answers") {
    const grouped = group.values.includes("");
    if (grouped) {
      return groupLines(group.values).map((line) => setting(key, joined(line)));
    }
    if (type === "parts") {
      return values.map((value) => setting(key, escapeList(value)));
    }
  }
  if (group.key === "Variants") {
    return [setting(key, joined(values))];
  }
  const isList =
    isListAttribute(group.key) || (!known && values.length > 1);
  return isList
    ? [setting(key, joined(values))]
    : values.map((value) => setting(key, value));
}

const typeOf = (question: AstQuestion): string =>
  question.attributes
    .find((attribute) => attribute.key === "Type")
    ?.values[0]?.trim()
    .toLowerCase() ?? "";

function blockOf(question: AstQuestion): string[] {
  const type = typeOf(question);
  const [text = "", ...more] = question.attributes
    .filter((attribute) => attribute.key === "Question")
    .flatMap((attribute) => attribute.values);
  const [heading = "", ...body] = text.split("\n");
  const mark = type === "section" ? "##" : "###";
  const lines = [`${mark} ${heading || type}`];
  if (more.length > 0) {
    lines.push(setting("question", joined(more)));
  }
  const rest = groupsOf(
    question.attributes.filter(
      (attribute) =>
        attribute.key !== "Question" &&
        !(type === "section" && attribute.key === "Type"),
    ),
  );
  for (const group of rest) {
    lines.push(
      ...(group.key === "Variants"
        ? question.attributes
            .filter((attribute) => attribute.key === "Variants")
            .map((attribute) => setting("variants", joined(attribute.values)))
        : linesOf(group, ITEM_WORDS, type)),
    );
  }
  if (body.length > 0) {
    lines.push("", ...body);
  }
  return lines;
}

const headerOrder = (key: string): number => {
  const index = HEADER_KEYS.indexOf(key);
  return index >= 0 ? index : HEADER_KEYS.length + attributeOrder(key);
};

function headOf(attributes: readonly AstAttribute[]): string[] {
  const groups = groupsOf(attributes).sort(
    (a, b) => headerOrder(a.key) - headerOrder(b.key),
  );
  const title = groups.find((group) => group.key === "Title")?.values[0]?.trim();
  const lines = title ? [`# ${title}`] : [];
  for (const group of groups) {
    if (group.key === "Title") {
      continue;
    }
    const isList = group.values.length > 1;
    const key = WORDS[group.key] ?? kebab(group.key);
    const values = group.values.filter((value) => value.length > 0);
    if (values.length > 0) {
      lines.push(setting(key, isList ? joined(values) : values[0]!));
    }
  }
  return lines;
}

export function format(doc: AstDocument, options: FormatOptions = {}): string {
  const sections: string[] = [];
  if (options.header !== false) {
    const head = headOf(doc.header);
    if (head.length > 0) {
      sections.push(head.join("\n"));
    }
  }
  for (const question of doc.questions) {
    sections.push(blockOf(question).join("\n"));
  }
  return `${sections.join("\n\n")}\n`;
}

/** Parse a string and write it back in canonical form. */
export function formatText(text: string): string {
  return format(parse(text).document);
}
