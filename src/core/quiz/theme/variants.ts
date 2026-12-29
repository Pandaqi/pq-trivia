/**
 * What a theme's `## quiz` words draw. `&` is the player's box. Only the looks a
 * theme asks for reach the page.
 */

const BIG = (more: string) => `& .pq-screen-start .pq-title${more},& .pq-screen-section .pq-title${more}`;
const PICTURE = "& .pq-media :is(img,video),& .pq-banner";
const STICKER = "color-mix(in srgb,var(--pq-answer-color,var(--pq-line-strong)) 45%,transparent)";

export const LOOK_CSS: Readonly<Record<string, string>> = {
  "card.flat": "& .pq-screen{border:0;box-shadow:none}",
  "card.sticker": `& .pq-screen{border:3px solid var(--pq-line-strong);border-radius:var(--pq-r-md);box-shadow:inset -5px -5px 0 color-mix(in srgb,var(--pq-line-strong) 45%,transparent)}`,
  "title.plain": `${BIG("")}{padding-bottom:0;border-bottom:0}`,
  "title.marker": `${BIG("")}{padding-bottom:.18em;border-bottom:6px solid var(--pq-title-color,var(--pq-honey))}`,
  "title.underline": `${BIG("")}{padding-bottom:.22em;border-bottom:3px double var(--pq-title-color,var(--pq-accent))}`,
  "answer.card": "& .pq-answer{box-shadow:var(--pq-shadow-1)}",
  "answer.sticker": `& .pq-answer,& .pq-match-item,& .pq-sort-item{border:2px solid var(--pq-answer-color,var(--pq-line-strong));border-radius:var(--pq-r-md);box-shadow:3px 3px 0 ${STICKER}}& .pq-answer:not(.pq-answer-static):hover{border-color:var(--pq-accent)}& .pq-answer[data-pq-selected="true"]{border-color:var(--pq-accent);background:var(--pq-honey-soft)}`,
  "answer.stripe": `& .pq-answer{border-left:5px solid var(--pq-answer-color,var(--pq-accent))}& .pq-answer[data-pq-selected="true"]{border-left-color:var(--pq-honey)}`,
  "picture.plain": `${PICTURE}{border:0;box-shadow:none}`,
  "picture.mount": `${PICTURE}{border:8px solid var(--pq-picture-color,var(--pq-slide));border-radius:var(--pq-r-md);box-shadow:0 12px 26px -16px rgb(0 0 0/.7)}`,
};

export const COLOR_CSS: Readonly<Record<string, string>> = {
  card: "& .pq-screen{--pq-screen-wash:var(--pq-card-color);background-color:var(--pq-card-color)}",
  title: "& .pq-title{color:var(--pq-title-color)}",
  answer: "& .pq-answer{border-color:var(--pq-answer-color)}",
  picture: `${PICTURE}{outline:2px solid var(--pq-picture-color)}`,
};

/** A theme's own mark, where the player shows that moment. */
const MARKS: Readonly<Record<string, string>> = {
  right: '.pq-answer[data-pq-correct="true"]::after',
  wrong: '.pq-answer[data-pq-selected="true"]:not([data-pq-correct="true"])::after',
  hint: ".pq-hints::before",
  time: ".pq-meta-clock::before",
  next: '[data-pq-action="next"]::after',
  lock: '[data-pq-action="lock"]::before',
};

export function iconCss(name: string): string {
  const target = MARKS[name];
  if (target === undefined) return "";
  return `& ${target}{content:"";display:inline-block;flex:none;width:1.2em;height:1.2em;margin-inline:.25em;vertical-align:middle;background:var(--theme-icon-${name}) center/contain no-repeat}`;
}
