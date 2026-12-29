/** Frame and progress bar, on or off. */

import type { JSX } from "preact";
import type { QuizConfig } from "../../core/quiz/types";
import type { Quiz } from "../../core/session/quiz";
import {
  progressBarOf,
  seamlessOf,
  setStoredSwitch,
  SurfaceSwitch,
} from "../platform/browser/storage/surface";
import { useT } from "../preact/i18n";

function Switch({
  name,
  label,
  checked,
  onChange,
}: {
  readonly name: string;
  readonly label: string;
  readonly checked: boolean;
  readonly onChange: (on: boolean) => void;
}): JSX.Element {
  return (
    <label class="pq-check">
      <input
        type="checkbox"
        checked={checked}
        data-switch={name}
        onChange={(event) => onChange(event.currentTarget.checked)}
      />
      {label}
    </label>
  );
}

export function SurfaceSettings({ quiz }: { readonly quiz: Quiz }): JSX.Element {
  const t = useT();
  const config: QuizConfig = quiz.config;
  const hasBar =
    config.hasProgressBar === true || config.progressBar !== undefined;
  return (
    <>
      <Switch
        name="seamless"
        label={t("settingsSeamless")}
        checked={seamlessOf(config)}
        onChange={(on) => {
          setStoredSwitch(SurfaceSwitch.Seamless, on);
          quiz.configure({ seamless: on });
        }}
      />
      {hasBar ? (
        <Switch
          name="progress-bar"
          label={t("settingsProgressBar")}
          checked={progressBarOf(config)}
          onChange={(on) => {
            setStoredSwitch(SurfaceSwitch.ProgressBar, on);
            quiz.configure({ progressBar: on });
          }}
        />
      ) : null}
    </>
  );
}
