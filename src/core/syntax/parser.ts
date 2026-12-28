/**
 * Text in, AST out. The reading is `wayward-syntax`; this file only says which
 * of its parts is a round, a screen or a question of a quiz.
 *
 * Tolerant by default: skip the bad line, keep the quiz.
 */

import {
  parse as parseFamily,
  type Node,
  type Problem,
  type Setting,
} from "@thewaywardmelody/wayward-syntax";
import { quiz as schema } from "@thewaywardmelody/wayward-syntax/quiz";
import type { AstAttribute, AstDocument, AstQuestion } from "./ast";
import {
  attributeOrder,
  findAttribute,
  findHeaderKey,
  isListAttribute,
} from "./attributeRegistry";
import {
  DiagnosticCodes,
  hasErrors,
  syntaxError,
  syntaxWarning,
  type Diagnostic,
} from "./diagnostics";
import { SYMBOLS } from "./symbols";
import { splitUnescaped } from "../values/coerce";

export enum Strictness {
  Tolerant = "tolerant",
  Strict = "strict",
  Ci = "ci",
}

export interface ParseOptions {
  readonly file?: string;
  readonly strictness?: Strictness;
}

export interface ParseResult {
  readonly document: AstDocument;
  readonly diagnostics: readonly Diagnostic[];
  readonly ok: boolean;
}

/** Family words for head facts that the model calls something else. */
const FACTS: Readonly<Record<string, string>> = {
  maker: "Author",
  summary: "Description",
};

/** Head settings that count for every question, under their quiz name. */
const HEAD_DEFAULTS: Readonly<Record<string, string>> = {
  points: "default-points",
  timer: "default-timer",
};

/** Settings of a round that each of its questions gets too. */
const FOR_ALL = ["type", "points", "timer", "media", "grade", "mode"];

/** Words of the family that are not the model's own words. */
const ITEM_WORDS: Readonly<Record<string, string>> = { note: "Notes" };

/** One attribute line per setting line, because each line is a group. */
const PER_LINE: ReadonlySet<string> = new Set(["Variants"]);

const listOf = (text: string): string[] =>
  splitUnescaped(text, "|")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

const rowsOf = (settings: readonly Setting[]): string[][] =>
  settings
    .flatMap((setting) => setting.value.split("\n"))
    .map(listOf)
    .filter((row) => row.length > 0);

function attribute(
  key: string,
  rawKey: string,
  values: string[],
  file: string,
  line: number,
): AstAttribute {
  return { key, rawKey, values, location: { file, line, column: 1 } };
}

const sorted = (attributes: AstAttribute[]): AstAttribute[] =>
  attributes.sort((a, b) => attributeOrder(a.key) - attributeOrder(b.key));

function headKey(key: string): string {
  return (
    FACTS[key] ?? HEAD_DEFAULTS[key] ?? findHeaderKey(key) ?? key.toLowerCase()
  );
}

function headOf(tree: Node, file: string): AstAttribute[] {
  const head = tree.settings.map((setting) => {
    const key = headKey(setting.key);
    const spec = schema.head[setting.key];
    const isList =
      spec?.is === "list" || spec?.is === "pairs" || key === "Author";
    const values = isList
      ? rowsOf([setting]).flat()
      : [setting.value.trim()].filter((value) => value.length > 0);
    return attribute(key, setting.key, values, file, setting.line);
  });
  if (tree.name) {
    head.push(attribute("Title", "Title", [tree.name], file, tree.line));
  }
  const prose = tree.body.map((line) => line.text).join("\n");
  if (prose && !head.some((entry) => entry.key === "Description")) {
    head.push(
      attribute("Description", "summary", [prose], file, tree.body[0]!.line),
    );
  }
  return head;
}

const itemKey = (key: string): string =>
  ITEM_WORDS[key] ?? findAttribute(key.replace(/[-_ ]/g, ""))?.key ?? key;

/**
 * Each line of `answers` is a group when the question has places to fill: one
 * per part, or per `[blank]`. An empty value marks the end of a group, which is
 * how the model keeps them apart.
 */
function answerValues(
  settings: readonly Setting[],
  type: string,
  text: string,
): string[] {
  const rows = rowsOf(settings);
  const oneGap = text.split(SYMBOLS.blank).length === 2;
  const grouped =
    type === "parts" ||
    (type === "cloze" && (rows.length > 1 || (oneGap && (rows[0]?.length ?? 0) > 1)));
  // Without alternatives a line is one answer, and needs no separator.
  return grouped && rows.some((row) => row.length > 1)
    ? rows.flatMap((row) => [...row, ""])
    : rows.flat();
}

/** The type nobody wrote down, when the answers or the text say it. */
function inferType(answers: readonly string[], text: string): string {
  if (answers.some((value) => splitUnescaped(value, SYMBOLS.match).length > 1)) {
    return "match";
  }
  return text.includes(SYMBOLS.blank) ? "cloze" : "";
}

function itemOf(
  node: Node,
  round: Node | null,
  file: string,
): AstQuestion {
  const own = new Set(node.settings.map((setting) => setting.key));
  const shared =
    round?.settings.filter(
      (setting) => FOR_ALL.includes(setting.key) && !own.has(setting.key),
    ) ?? [];
  const settings = [...node.settings, ...shared];
  const inherited = new Set(shared.map((setting) => itemKey(setting.key)));
  const groups = new Map<string, Setting[]>();
  for (const setting of settings) {
    const key = itemKey(setting.key);
    groups.set(key, [...(groups.get(key) ?? []), setting]);
  }

  const body = node.body.map((line) => line.text).join("\n");
  const text = body ? `${node.name}\n${body}` : node.name;
  const written = groups.get("Type")?.[0]?.value.trim() ?? "";
  const answers = groups.get("Answers") ?? [];
  const inferred = written || inferType(rowsOf(answers).flat(), text);
  const type = inferred.toLowerCase() === "multiple" ? "choice" : inferred;

  const attributes: AstAttribute[] = [];
  const more = rowsOf(groups.get("Question") ?? []).flat();
  attributes.push(
    attribute("Question", "Question", [text, ...more], file, node.line),
  );
  if (type) {
    const line = groups.get("Type")?.[0]?.line ?? node.line;
    const made = attribute("Type", "type", [type], file, line);
    const guessed = !written || inherited.has("Type");
    attributes.push(guessed ? { ...made, inherited: true } : made);
  }

  for (const [key, group] of groups) {
    if (key === "Type" || key === "Question") {
      continue;
    }
    const { key: rawKey, line } = group[0]!;
    const push = (values: string[]): void => {
      const made = attribute(key, rawKey, values, file, line);
      attributes.push(
        inherited.has(key) ? { ...made, inherited: true } : made,
      );
    };
    if (key === "Answers") {
      push(answerValues(group, type.toLowerCase(), text));
      continue;
    }
    if (PER_LINE.has(key)) {
      rowsOf(group).forEach(push);
      continue;
    }
    push(
      isListAttribute(key) || findAttribute(key) === undefined
        ? rowsOf(group).flat()
        : group.map((setting) => setting.value.trim()).filter(Boolean),
    );
  }

  return {
    attributes: sorted(attributes),
    location: { file, line: node.line, column: 1 },
  };
}

/** A round is a screen of its own, named by its heading. */
function sectionOf(node: Node, file: string): AstQuestion {
  const settings = node.settings.filter((setting) => setting.key !== "type");
  const item = itemOf({ ...node, settings }, null, file);
  const attributes = item.attributes.filter((entry) => entry.key !== "Type");
  attributes.push(attribute("Type", "type", ["section"], file, node.line));
  return { ...item, attributes: sorted(attributes) };
}

function blocksOf(tree: Node, file: string): AstQuestion[] {
  return tree.nodes.flatMap((node) =>
    node.level === 2
      ? [
          sectionOf(node, file),
          ...node.nodes.map((child) => itemOf(child, node, file)),
        ]
      : [itemOf(node, null, file)],
  );
}

/** Values are judged by the model, which knows what each one means. */
const PROBLEMS: readonly (readonly [RegExp, string])[] = [
  [/is no setting here/, DiagnosticCodes.UnknownAttribute],
  [/needs a unit/, DiagnosticCodes.InvalidDuration],
  [/cannot be used together|has no wrong options/, DiagnosticCodes.InvalidValue],
  [/set twice|both a value and a group/, DiagnosticCodes.InvalidValue],
  [/second title|needs a space|never closed|setting after text/i, DiagnosticCodes.InvalidLine],
];

function diagnosticOf(problem: Problem, file: string): Diagnostic[] {
  const code = PROBLEMS.find(([pattern]) => pattern.test(problem.why))?.[1];
  if (code === undefined) {
    return [];
  }
  const report = problem.level === "error" ? syntaxError : syntaxWarning;
  return [
    report(code, `${problem.why}.`, {
      location: { file, line: problem.line, column: 1 },
      suggestion: problem.fix,
    }),
  ];
}

export function parse(text: string, options: ParseOptions = {}): ParseResult {
  const file = options.file ?? "<text>";
  const { tree, problems } = parseFamily(text, schema);
  const diagnostics = problems.flatMap((problem) => diagnosticOf(problem, file));
  const document: AstDocument = {
    header: sorted(headOf(tree, file)),
    questions: blocksOf(tree, file),
  };
  const failOnWarnings =
    options.strictness === Strictness.Ci && diagnostics.length > 0;
  return {
    document,
    diagnostics,
    ok: !hasErrors(diagnostics) && !failOnWarnings,
  };
}
