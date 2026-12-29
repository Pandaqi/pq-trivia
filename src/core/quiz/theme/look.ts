/** What a theme can change in a quiz, in words for people. */

import type { Look } from "@thewaywardmelody/wayward-syntax/theme";

export const QUIZ_LOOK: Look = {
  tool: "quiz",
  settings: { headings: ["regular", "bold"] },
  things: {
    card: { look: ["flat", "sticker"], color: true },
    title: { look: ["plain", "marker", "underline"], color: true },
    answer: { look: ["card", "sticker", "stripe"], color: true },
    picture: { look: ["plain", "mount"], color: true },
  },
};
