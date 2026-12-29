/**
 * Old quiz files to the family form. A one-time job, so it lives outside the
 * package: the player only reads the new form.
 *
 *   bun run tools/convert/cli.ts <file.trivia...>
 */

import type { AstAttribute, AstQuestion } from "../../src/core/syntax/ast";
import { CONFIG_HEADER_ROWS, normaliseConfigName } from "../../src/core/syntax/configAttributes";
import { format } from "../../src/core/syntax/serialize";
import { OLD_HEADER_NAMES } from "./oldNames";
import { parse } from "./oldParser";

const truthy = (value: string | undefined): boolean =>
  /^(true|yes|on|1)$/i.test(value?.trim() ?? "");

const NEW_NAME = new Map(CONFIG_HEADER_ROWS.map((row) => [row.key, row.attribute]));
const OLD_NAME = new Map(
  OLD_HEADER_NAMES.map(([old, key]) => [normaliseConfigName(old), NEW_NAME.get(key)!]),
);

/** Header keys that were folded into another setting. */
const FOLDED: Readonly<Record<string, readonly [string, (value: string) => string]>> = {
  keepquestionorder: ["shuffle-questions", (v) => (truthy(v) ? "no" : "")],
  keepsectionorder: ["shuffle-rounds", (v) => (truthy(v) ? "no" : "")],
  keepanswerorder: ["", () => ""],
  hidepointsonanswers: ["hide-points", (v) => (truthy(v) ? "answers" : "")],
  hidescoreonanswers: ["hide-points", (v) => (truthy(v) ? "answers" : "")],
  syncpropertieswithtranslations: ["same-in-all-languages", (v) => v],
  toolbar: ["buttons", (v) => v],
  filenames: ["question-files", (v) => v],
};

function headerAttribute(attribute: AstAttribute): AstAttribute[] {
  const name = normaliseConfigName(attribute.rawKey);
  if (name === "quiz") {
    return [{ ...attribute, key: "Title" }];
  }
  if (name === "syntax") {
    return [];
  }
  const folded = FOLDED[name];
  if (folded !== undefined) {
    const [key, change] = folded;
    const values = attribute.values.map(change).filter(Boolean);
    return values.length === 0 ? [] : [{ ...attribute, key, rawKey: key, values }];
  }
  const key = OLD_NAME.get(name);
  if (key === undefined) {
    return [attribute];
  }
  const seconds = (value: string) => (key === "default-timer" && /^[\d.]+$/.test(value) ? `${value}s` : value);
  return [{ ...attribute, key, rawKey: key, values: attribute.values.map(seconds) }];
}

/** `30` meant seconds. The family wants the unit. */
const seconds = (value: string): string => (/^[\d.]+$/.test(value.trim()) ? `${value.trim()}s` : value);

/** One change of spelling per attribute that had its own signs. */
const VALUES: Readonly<Record<string, (value: string, type: string) => string>> = {
  Timer: seconds,
  RoundTimer: seconds,
  Parts: (value) =>
    value
      .split("|")
      .map((part) => part.split(":").map((piece) => piece.trim()).join(" :: "))
      .join(" | "),
  Answers: (value, type) => (type === "match" ? value.replace(/\s*~\s*/, " :: ") : value),
  Correct: (value, type) => {
    if (type === "match") return value.replace(/\s*~\s*/, " :: ");
    return type === "classification" || type === "diagram" ? value.replace(/\s*@\s*/, " :: ") : value;
  },
};

function question(block: AstQuestion): AstQuestion {
  const type =
    block.attributes.find((a) => a.key === "Type")?.values[0]?.toLowerCase().replace(/^oddoneout$/, "odd-one-out") ?? "";
  return {
    ...block,
    attributes: withChoice(block.attributes).map((attribute) => {
      const change = VALUES[attribute.key];
      if (attribute.key === "Type") return { ...attribute, values: [type || attribute.values[0]!] };
      return change ? { ...attribute, values: attribute.values.map((v) => change(v, type)) } : attribute;
    }),
  };
}

/** Old files showed options under a `[blank]`. That sign alone now means typing into the gap. */
function withChoice(attributes: AstQuestion["attributes"]): AstQuestion["attributes"] {
  const of = (key: string) => attributes.find((a) => a.key === key);
  const answers = of("Answers");
  const options = answers?.values.join("|").split("|").length ?? 0;
  const gap = of("Question")?.values.some((v) => v.includes("[blank]"));
  if (of("Type") || !answers || !gap || options < 2) return attributes;
  return [...attributes, { ...answers, key: "Type", rawKey: "type", values: ["choice"] }];
}

const nameOf = (block: AstQuestion): string =>
  block.attributes.find((a) => a.key === "Question")?.values[0]?.toLowerCase() ?? "";

const isRound = (block: AstQuestion): boolean =>
  block.attributes.some((a) => a.key === "Type" && a.values[0] === "section");

/** `## Name` followed by `Type => Section` was one round, written twice. */
function mergeRounds(blocks: readonly AstQuestion[]): AstQuestion[] {
  const out: AstQuestion[] = [];
  for (const block of blocks) {
    const last = out[out.length - 1];
    if (last && isRound(last) && isRound(block) && nameOf(last) === nameOf(block)) {
      const more = block.attributes.filter((a) => a.key !== "Type" && a.key !== "Question");
      out[out.length - 1] = { ...last, attributes: [...last.attributes, ...more] };
    } else {
      out.push(block);
    }
  }
  return out;
}

export function convert(text: string): string {
  const { document } = parse(text);
  return format({
    header: document.header.flatMap(headerAttribute),
    questions: mergeRounds(document.questions.map(question)),
  });
}
