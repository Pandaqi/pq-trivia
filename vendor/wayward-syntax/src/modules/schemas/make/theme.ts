// @ts-nocheck
import { keys } from "../../questions/keys.ts";
import { checkContrast } from "../../theme/contrast.ts";
import { OPEN, part, schema } from "../common.ts";

const colors = part(
  "settings",
  { ...keys("color", "paper surface ink accent", "The * colour"), ...OPEN },
  { check: checkContrast },
);

export const theme = schema("theme", ".theme", {}, {
  colors,
  dark: colors,
  fonts: part("settings", { ...keys("pairs", "heading body", "The * font and its file"), ...OPEN }),
  shape: part("settings", OPEN),
  sound: part("settings", OPEN),
  "*": part("settings", OPEN, { many: true }),
});
