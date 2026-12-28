// @ts-nocheck
import { keys } from "../../questions/keys.ts";
import { OPEN, part, schema } from "../common.ts";

const PLACE = keys("text", "when where pov", "* of what happens");

const EVENT = {
  ...PLACE,
  ...keys("number", "weight", "How big the event is, 1 to 3"),
  ...keys("pairs", "who born adopts gets loses gives learns moves starts ends changes", "Who * what"),
  ...keys("list", "dies marries parts founds destroys refers", "Who or what *"),
  ...keys("text", "line", "The first words of the sentence that proves it"),
  ...keys("yesno", "secret", "Whether no published story tells this yet"),
};

const chapter = part("items", { ...PLACE, ...keys("pairs", "who", "* is in the chapter") }, {
  many: true,
  kinds: { event: part("prose", EVENT) },
});

const thing = part("settings", OPEN, { many: true });

export const lore = schema(
  "lore",
  ".lore",
  { ...PLACE, ...keys("text", "calendar status", "The * of the file") },
  { chapter, person: thing, place: thing, group: thing, item: thing, "*": part("items", EVENT, { many: true }) },
);
