import type { Look } from "@thewaywardmelody/wayward-syntax/theme";
import type { Wearer } from "@thewaywardmelody/wayward-syntax/theme/web";

export const QUIZ_LOOK: Look = {
  tool: "quiz",
  wears: {
    title: "the question",
    panel: "the slide",
    button: "Next",
    choice: "an answer",
    field: "a typed answer",
    picture: "a picture",
    tip: "the explanation and hints",
    label: "answer letters, points and the kicker",
    bar: "clock and score",
    line: "between two parts",
  },
};

export const wearer = (root: string): Wearer => ({
  root,
  states: {
    primary: ".pq-primary",
    selected: '[data-pq-selected="true"]:not([data-pq-correct])',
    right: '[data-pq-correct="true"]',
    wrong: '[data-pq-correct="false"]',
  },
  icons: {
    right: '.pq-answer[data-pq-correct="true"]::after',
    wrong:
      '.pq-answer[data-pq-selected="true"]:not([data-pq-correct="true"])::after',
    hint: ".pq-hints::before",
    time: ".pq-meta-clock::before",
    next: '[data-pq-action="next"]::after',
    back: '[data-pq-action="prev"]::before',
    lock: '[data-pq-action="lock"]::before',
    open: '[data-pq-action="reveal"]::before',
    settings: ".pq-settings-toggle::before",
    sound: "audio + .pq-media-credit::before",
    play: '[data-pq-action="start"]::before',
    pause: '[data-pq-action="pause"]::before',
    points: ".pq-points::before",
    print: '[data-pq-action="print"]::before',
  },
  cover: ".pq-screen-start",
  confetti: ".pq-confetti",
  base: "--w-surface:var(--pq-slide);--w-ink:var(--pq-ink);--w-line:var(--pq-line-strong);--w-accent:var(--pq-accent);--w-accent-ink:var(--pq-accent-ink);--w-good:var(--pq-right);--w-heading:var(--pq-font-heading);--w-title-margin:auto",
});

export function slideCss(root: string): string {
  const card = `${root}[data-themed][data-wears~="panel"]`;
  const veil =
    "color-mix(in srgb,var(--pq-paper) calc(var(--pq-theme-fade,0)*100%),transparent)";
  return [
    `${card}{background-image:linear-gradient(${veil},${veil}),var(--pq-theme-image,none);background-size:cover;background-position:center}`,
    `${card} .pq-screen{--gap:clamp(.5rem,2.2vw,1.5rem);margin:var(--gap);height:calc(100% - var(--gap) * 2)}`,
    `${card}[data-pq-layout="inline"] .pq-screen{margin-block:0;height:auto}`,
  ].join("\n");
}
