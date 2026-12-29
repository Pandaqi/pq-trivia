/** V2's edge clicks: left turns back, right goes on. Off unless the host asks. */

import { useEffect } from "preact/hooks";
import type { Quiz } from "../../../core/session/quiz";

export function useEdgeClicks(quiz: Quiz, settingsOpen: boolean): void {
  useEffect(() => {
    if (quiz.config.enableMouse !== true) {
      return;
    }
    const onClick = (event: MouseEvent) => {
      if (settingsOpen) {
        return;
      }
      if (
        quiz.config.disableTouch === true &&
        event instanceof PointerEvent &&
        event.pointerType === "touch"
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (target?.closest("button, a, input, textarea, select, video, audio")) {
        return;
      }
      const width = window.innerWidth;
      if (event.clientX < width * 0.15) {
        quiz.prev();
      } else if (event.clientX > width * 0.85) {
        quiz.next();
      }
    };
    window.addEventListener("click", onClick);
    return () => window.removeEventListener("click", onClick);
  }, [quiz, settingsOpen]);
}
