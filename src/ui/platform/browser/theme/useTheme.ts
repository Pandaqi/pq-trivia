/** Puts the theme on the player and plays its sounds. */

import type { RefObject } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { Quiz } from "../../../../core/session/quiz";
import { ScreenKind, type ScreenViewModel } from "../../../../core/session/viewModel";
import { getTheme, subscribeTheme, type ThemeRuntime } from ".";

const PICKED = '[data-pq-selected="true"]';

export function useTheme(
  quiz: Quiz,
  root: RefObject<HTMLDivElement | null>,
  screen: ScreenViewModel | null,
): number {
  const applied = useRef<ThemeRuntime | null>(null);
  const heard = useRef("");
  const [version, setVersion] = useState(0);

  useEffect(() => subscribeTheme(() => setVersion((value) => value + 1)), []);

  /** The site and the reader decide whether there is sound at all. */
  const play = (moment: string): void => {
    if (quiz.config.host?.sound === "off" || quiz.config.timerSound === false) return;
    applied.current?.play(moment);
  };

  useEffect(() => {
    const element = root.current;
    if (element === null) return;
    const theme = getTheme();
    if (applied.current !== theme) applied.current?.clear(element);
    applied.current = theme;
    const question = screen?.kind === ScreenKind.Question ? screen : null;
    theme?.apply(element, question?.id ?? screen?.kind ?? "quiz", question?.mood ?? null);

    if (screen?.kind === ScreenKind.Results && heard.current !== "results") {
      heard.current = "results";
      play("finish");
    }
    if (question?.revealed !== true || heard.current === question.id) return;
    heard.current = question.id;
    if (element.querySelector(PICKED) === null) {
      play("open");
      return;
    }
    play(element.querySelector(`${PICKED}[data-pq-correct="true"]`) === null ? "wrong" : "right");
  }, [version, screen]);

  useEffect(() => {
    const element = root.current;
    const click = (event: Event): void => {
      const button = (event.target as Element).closest("button");
      if (button !== null) play(button.closest(".pq-start-actions") === null ? "click" : "start");
    };
    element?.addEventListener("click", click);
    return () => element?.removeEventListener("click", click);
  });

  return version;
}
