/** Product pictures: a thumbnail, a banner and shots of the quiz in use. */

import { pathToFileURL } from "node:url";
import { join } from "node:path";
import type { QuizModel } from "../../core/model/quiz";
import { fontOptions, type ThemeSettings } from "../../core/quiz/theme";
import { pluralKey } from "../../core/values/marks";
import { parseMediaDescriptor, MediaKind } from "../../core/values/media";
import { translator } from "../../i18n/dictionary";
import type { Page, View } from "../browser";
import { escapeHtml } from "./page";

const THUMBNAIL: View = { width: 800, height: 600 };
const BANNER: View = { width: 1600, height: 600 };
const SHOT: View = { width: 1200, height: 800 };
const MAX_ANSWERS = 4;
const LETTERS = ["A", "B", "C", "D"];

/** A still moment: no clock, no chance, no moving parts. */
export const FREEZE = `
  Date.now = () => 0;
  Math.random = () => 0.42;
  localStorage.clear();
  addEventListener("DOMContentLoaded", () => {
    const style = document.createElement("style");
    style.textContent = "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}.pq-live-actions,.pq-insert,.pq-settings-toggle{display:none!important}";
    document.head.append(style);
  });
`;

export interface Poster {
  readonly title: string;
  readonly summary: string;
  readonly language: string;
  readonly quiz: QuizModel;
  readonly theme: ThemeSettings | null;
  /** Where the theme's fonts and backgrounds are, from the bundle root. */
  readonly themeFolder: string;
}

const settled = (images: readonly string[]) => `(async () => {
  const loaded = (link) => link.sheet ? null : new Promise((done) => { link.onload = link.onerror = done; });
  await Promise.all([...document.querySelectorAll("link[rel=stylesheet]")].map(loaded));
  await Promise.all(${JSON.stringify(images)}.map((path) => { const image = new Image(); image.src = new URL(path, document.baseURI).href; return image.decode().catch(() => {}); }));
  await document.fonts.ready;
  await Promise.all([...document.images].map((image) => image.decode().catch(() => {})));
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  await new Promise((done) => setTimeout(done, 250));
})()`;

/** Markdown marks have no place on a poster. */
const plain = (text: string) =>
  text.replace(/!\[[^\]]*\]\([^)]*\)|[*_`]/g, "").trim();

function stats({ quiz, language }: Poster): string {
  const t = translator(language);
  const count = (number: number, word: string) =>
    number === 0
      ? ""
      : `<li><b>${number}</b> ${escapeHtml(t(pluralKey(number, word)))}</li>`;
  return `<ul>${count(quiz.questions.length, "question")}${count(quiz.rounds.length > 1 ? quiz.rounds.length : 0, "round")}</ul>`;
}

/** The first question with short written answers, for the banner. */
function sample(quiz: QuizModel): string {
  const written = (answer: string) =>
    parseMediaDescriptor(answer).kind === MediaKind.File;
  const question = quiz.questions.find(
    (one) =>
      one.answers.length >= 2 &&
      one.answers.every(
        (answer) => written(answer.text) && answer.text.length < 40,
      ),
  );
  if (question === undefined) return "";
  const answers = question.answers
    .slice(0, MAX_ANSWERS)
    .map(
      (answer, index) =>
        `<li><b>${LETTERS[index]}</b>${escapeHtml(plain(answer.text))}</li>`,
    );
  return `<div class="card"><h2>${escapeHtml(plain(question.text.map((one) => one.text).join(" ")))}</h2><ol>${answers.join("")}</ol></div>`;
}

function themeStyles({ theme, themeFolder }: Poster): string {
  if (theme === null) return "";
  const tokens = Object.entries(theme.tokens).map(
    ([name, value]) => `${name}:${value};`,
  );
  const faces = theme.fonts.map((font) => {
    const { weight, style } = fontOptions(font);
    return `@font-face{font-family:"${font.family}";src:url("${themeFolder}${font.file}");font-weight:${weight};font-style:${style}}`;
  });
  const slots = theme.fonts.map(
    (font) => `--pq-font-${font.slot}:"${font.family}";`,
  );
  const [background] = theme.backgrounds;
  const image =
    background === undefined
      ? ""
      : `body{background-image:url("${themeFolder}${background}")}`;
  return `${faces.join("")}:root{${tokens.join("")}${slots.join("")}}${image}`;
}

const STYLE = `
  *{box-sizing:border-box;margin:0;padding:0}
  :root{color-scheme:light}
  html,body{width:100%;height:100%;overflow:hidden}
  body{background:var(--pq-paper);color:var(--pq-ink);font-family:var(--pq-font-body);display:flex;align-items:stretch;padding:40px;gap:40px}
  .slide,.card{background:var(--pq-slide);border:2px solid var(--pq-line);border-radius:28px;box-shadow:0 14px 40px rgb(0 0 0 / .14)}
  .slide{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;padding:48px 56px;gap:22px;position:relative;overflow:hidden}
  .slide::before{content:"";position:absolute;inset:0 0 auto 0;height:16px;background:linear-gradient(90deg,var(--pq-accent) 0 50%,var(--pq-honey) 50% 75%,var(--pq-fern) 75%)}
  .kicker{font-size:22px;letter-spacing:.14em;text-transform:uppercase;color:var(--pq-accent);font-weight:700}
  h1{font-family:var(--pq-font-heading);line-height:1.04;overflow-wrap:anywhere}
  p.summary{font-size:26px;line-height:1.4;color:var(--pq-muted);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
  ul{display:flex;flex-wrap:wrap;gap:14px;list-style:none}
  ul li{font-size:24px;padding:10px 22px;border-radius:99px;background:var(--pq-paper-deep)}
  .card{width:640px;padding:48px 44px;display:flex;flex-direction:column;justify-content:center;gap:28px;transform:rotate(1.2deg)}
  h2{font-family:var(--pq-font-heading);font-size:34px;line-height:1.2}
  ol{list-style:none;display:grid;gap:14px}
  ol li{display:flex;gap:18px;align-items:center;font-size:25px;padding:14px 18px;border-radius:14px;background:var(--pq-paper);border:2px solid var(--pq-line)}
  ol b{display:grid;place-items:center;width:44px;height:44px;flex:none;border-radius:10px;background:var(--pq-accent);color:var(--pq-accent-ink)}
`;

/** A long title gets smaller type, so it stays on the picture. */
function titleSize(title: string): number {
  if (title.length <= 18) return 88;
  return title.length <= 36 ? 68 : 50;
}

export function posterPage(poster: Poster, wide: boolean): string {
  const t = translator(poster.language);
  const summary =
    poster.summary === ""
      ? ""
      : `<p class="summary">${escapeHtml(plain(poster.summary))}</p>`;
  return `<!doctype html>
<html lang="${poster.language}"><head><meta charset="utf-8">
<link rel="stylesheet" href="theme/paper.css">
<style>${STYLE}${themeStyles(poster)}</style></head>
<body><div class="slide"><p class="kicker">${escapeHtml(t("quizWord"))}</p>
<h1 style="font-size:${titleSize(poster.title)}px">${escapeHtml(poster.title)}</h1>${summary}${stats(poster)}</div>
${wide ? sample(poster.quiz) : ""}</body></html>
`;
}

/** Real questions only, no round screens. One with a picture shows best. */
const PICK = `
  const all = quiz.state.plan.questions.map((question, index) => ({ question, index }))
    .filter(({ question }) => !["section", "start", "end"].includes(question.type));
  const shown = all.find(({ question }) => question.media.length > 0) ?? all[0];
  const other = all.find((one) => one !== shown && one.question.answers.length > 1) ?? all.find((one) => one !== shown) ?? shown;
`;

/** The start screen, a question, and a question with its answer shown. */
const MOMENTS = [
  "quiz.goToStart()",
  "quiz.goTo(shown.index)",
  "quiz.goTo(other.index); quiz.reveal()",
];

export async function pictureFiles(
  page: Page,
  stage: string,
  poster: Poster,
): Promise<Record<string, Uint8Array>> {
  const files: Record<string, Uint8Array> = {};
  const images =
    poster.theme?.backgrounds.map((path) => `${poster.themeFolder}${path}`) ??
    [];
  const url = (name: string) => pathToFileURL(join(stage, name)).href;
  await page.prepare(FREEZE);
  for (const [name, view, file] of [
    ["thumbnail", THUMBNAIL, "thumbnail.html"],
    ["banner", BANNER, "banner.html"],
  ] as const) {
    await page.open(url(file), view);
    await page.evaluate(settled(images));
    files[`assets/${name}.webp`] = await page.screenshot();
  }
  await page.open(url("index.html"), SHOT);
  // The theme folder is written for the page's base, one folder down.
  const inPage = images.map((path) => `../${path}`);
  await page.evaluate("PQTrivia.current.loading");
  for (const [index, moment] of MOMENTS.entries()) {
    await page.evaluate(
      `(() => { const quiz = PQTrivia.current; ${PICK} ${moment}; })()`,
    );
    await page.evaluate(settled(inPage));
    files[`assets/shot-${index + 1}.webp`] = await page.screenshot();
  }
  return files;
}
