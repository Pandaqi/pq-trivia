/**
 * The facts of a work. Sites, catalogue and store read these and never the
 * source file. Pure: the same text always gives the same facts.
 */

import { parse } from "@thewaywardmelody/wayward-syntax";
import { quiz as SCHEMA } from "@thewaywardmelody/wayward-syntax/quiz";
import { buildQuiz } from "./model/quiz";

/** Null when the file does not say. Empty when it says there is none. */
export type Ai = string[];

export interface Audience {
  grade?: string;
  age?: string;
}

export interface WorkInfo {
  id: string;
  title: string;
  summary: string;
  kind: "quiz";
  languages: string[];
  maker: string;
  version: string;
  seed: string;
  theme: string;
  topics: string[];
  audience?: Audience;
  minutes?: number;
  players?: [number, number];
  ai: Ai | null;
  media: string[];
  count: Record<string, number>;
}

const NONE = ["", "no", "none"];

function slug(text: string): string {
  return (
    text
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "quiz"
  );
}

function list(value: string): string[] {
  return value
    .split(/[|\n]/)
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

function playersOf(value: string): [number, number] | undefined {
  const [low, high = low] = (value.match(/\d+/g) ?? []).map(Number);
  return low === undefined || high === undefined ? undefined : [low, high];
}

export function describe(text: string): WorkInfo {
  const { tree } = parse(text, SCHEMA);
  const head = new Map(tree.settings.map((entry) => [entry.key, entry.value]));
  const say = (key: string): string => head.get(key) ?? "";
  const model = buildQuiz(text);
  const title = model.meta.title;
  const languages = [...list(say("language")), ...list(say("languages"))];
  const media = [...model.questions, model.start, model.end]
    .flatMap((question) => question?.media.map((item) => item.path) ?? [])
    .concat(list(say("image")));
  const audience: Audience = {
    ...(say("grade") === "" ? {} : { grade: say("grade") }),
    ...(say("age") === "" ? {} : { age: say("age") }),
  };
  const minutes = Number.parseInt(say("minutes"), 10);
  const players = playersOf(say("players"));
  const ai = head.has("ai")
    ? list(say("ai")).filter((entry) => !NONE.includes(entry.toLowerCase()))
    : null;

  return {
    id: say("id") || slug(title),
    title,
    summary: say("summary"),
    kind: "quiz",
    languages: languages.length === 0 ? ["en"] : [...new Set(languages)],
    maker: say("maker") || say("author"),
    version: say("version"),
    seed: say("seed"),
    theme: say("theme"),
    topics: list(say("topics")),
    ...(Object.keys(audience).length === 0 ? {} : { audience }),
    ...(Number.isNaN(minutes) ? {} : { minutes }),
    ...(players === undefined ? {} : { players }),
    ai,
    media: [...new Set(media)],
    count: {
      questions: model.questions.length,
      rounds: model.rounds.length,
    },
  };
}
