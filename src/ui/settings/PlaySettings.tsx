/**
 * The play settings a quiz file could always set, now in the panel too.
 *
 * Three short sections: timers, scoring, lifelines. Everything here writes the
 * same config keys as the header, so a file and the panel never disagree.
 */

import type { JSX } from "preact";
import { Lifeline } from "../../core/grading/aids";
import { ScoringPreset } from "../../core/grading/points";
import type { Quiz } from "../../core/session/quiz";
import { useT } from "../preact/i18n";
import { SettingsSection } from "../preact/screens/Info";

type TimerStrategy = "expire" | "skip" | "continue";

/** `undefined` and zero both mean "no timer"; the box shows nothing. */
function seconds(value: number | undefined): string {
  return value === undefined || value === 0 ? "" : String(value);
}

function fromSeconds(text: string): number | undefined {
  const value = Number(text);
  return text.trim() === "" || !Number.isFinite(value) || value <= 0
    ? undefined
    : value;
}

/** `undefined` and zero both mean "no limit". */
function minutes(value: number | undefined): string {
  return value === undefined || value === 0
    ? ""
    : String(Math.round(value / 60000));
}

function fromMinutes(text: string): number | undefined {
  const value = fromSeconds(text);
  return value === undefined ? undefined : value * 60000;
}

function NumberSetting({
  label,
  value,
  step = 1,
  onCommit,
}: {
  readonly label: string;
  readonly value: string;
  readonly step?: number;
  readonly onCommit: (text: string) => void;
}): JSX.Element {
  return (
    <label class="pq-field">
      <span class="pq-field-label">{label}</span>
      <input data-thing="field"
        class="pq-input"
        type="number"
        min={0}
        step={step}
        value={value}
        onInput={(event) => onCommit(event.currentTarget.value)}
      />
    </label>
  );
}

function Timers({ quiz }: { readonly quiz: Quiz }): JSX.Element {
  const t = useT();
  const config = quiz.config;
  return (
    <SettingsSection label={t("settingsTimers")} note={t("settingsTimersNote")}>
      <NumberSetting
        label={t("timerPerQuestion")}
        value={seconds(config.defaultTimer)}
        onCommit={(text) => quiz.configure({ defaultTimer: fromSeconds(text) })}
      />
      <NumberSetting
        label={t("timerPerRound")}
        value={seconds(
          config.roundTimer === undefined
            ? undefined
            : config.roundTimer / 1000,
        )}
        onCommit={(text) => {
          const value = fromSeconds(text);
          quiz.configure({
            roundTimer: value === undefined ? undefined : value * 1000,
          });
        }}
      />
      <NumberSetting
        label={t("timerWholeQuiz")}
        value={minutes(config.quizLimit)}
        onCommit={(text) => quiz.configure({ quizLimit: fromMinutes(text) })}
      />
      <label class="pq-check">
        <input
          type="checkbox"
          checked={config.allowTimerOnSections === true}
          onChange={(event) =>
            quiz.configure({
              allowTimerOnSections: event.currentTarget.checked,
            })
          }
        />
        {t("timerOnSections")}
      </label>
      <label class="pq-check">
        <input
          type="checkbox"
          checked={config.hideTimerGlobal === true}
          onChange={(event) =>
            quiz.configure({ hideTimerGlobal: event.currentTarget.checked })
          }
        />
        {t("hideTimer")}
      </label>
      <label class="pq-check">
        <input
          type="checkbox"
          checked={config.hideTimerQuestion === true}
          onChange={(event) =>
            quiz.configure({ hideTimerQuestion: event.currentTarget.checked })
          }
        />
        {t("hideQuestionTimer")}
      </label>
      <label class="pq-field">
        <span class="pq-field-label">{t("timerStrategyLabel")}</span>
        <select data-thing="field"
          class="pq-input"
          value={config.timerStrategy ?? "expire"}
          onChange={(event) =>
            quiz.configure({
              timerStrategy: event.currentTarget.value as TimerStrategy,
            })
          }
        >
          <option value="expire">{t("timerExpire")}</option>
          <option value="skip">{t("timerSkip")}</option>
          <option value="continue">{t("timerContinue")}</option>
        </select>
      </label>
    </SettingsSection>
  );
}

function Scoring({ quiz }: { readonly quiz: Quiz }): JSX.Element {
  const t = useT();
  const config = quiz.config;
  return (
    <SettingsSection
      label={t("settingsScoring")}
      note={t("settingsScoringNote")}
    >
      <NumberSetting
        label={t("pointsPerQuestion")}
        value={seconds(config.defaultPoints)}
        onCommit={(text) =>
          quiz.configure({ defaultPoints: fromSeconds(text) })
        }
      />
      <label class="pq-field">
        <span class="pq-field-label">{t("scoringPreset")}</span>
        <select data-thing="field"
          class="pq-input"
          value={config.scoringPreset ?? ScoringPreset.Standard}
          onChange={(event) =>
            quiz.configure({
              scoringPreset: event.currentTarget.value as ScoringPreset,
            })
          }
        >
          <option value={ScoringPreset.Standard}>{t("scoringStandard")}</option>
          <option value={ScoringPreset.Negative}>{t("scoringNegative")}</option>
          <option value={ScoringPreset.AllOrNothing}>
            {t("scoringAllOrNothing")}
          </option>
          <option value={ScoringPreset.Partial}>{t("scoringPartial")}</option>
        </select>
      </label>
      <NumberSetting
        label={t("negativeMarking")}
        step={0.05}
        value={
          config.negativeMarking === undefined
            ? ""
            : String(config.negativeMarking)
        }
        onCommit={(text) => {
          const value = Number(text);
          quiz.configure({
            negativeMarking:
              text.trim() === "" || !Number.isFinite(value)
                ? undefined
                : Math.min(1, Math.max(0, value)),
          });
        }}
      />
      <label class="pq-check">
        <input
          type="checkbox"
          checked={config.streaks === true}
          onChange={(event) =>
            quiz.configure({ streaks: event.currentTarget.checked })
          }
        />
        {t("streaks")}
      </label>
      <label class="pq-field">
        <span class="pq-field-label">{t("pointsVisibility")}</span>
        <select data-thing="field"
          class="pq-input"
          value={
            config.hidePoints === true
              ? "hide"
              : config.hidePoints === "answers"
                ? "answers"
                : "show"
          }
          onChange={(event) => {
            const next = event.currentTarget.value;
            quiz.configure({
              hidePoints:
                next === "hide" ? true : next === "answers" ? "answers" : false,
            });
          }}
        >
          <option value="show">{t("pointsShow")}</option>
          <option value="answers">{t("pointsAfterReveal")}</option>
          <option value="hide">{t("pointsHide")}</option>
        </select>
      </label>
    </SettingsSection>
  );
}

function Play({ quiz }: { readonly quiz: Quiz }): JSX.Element {
  const t = useT();
  const config = quiz.config;
  const chosen = config.lifelines ?? [];
  const labels: readonly { id: Lifeline; key: string }[] = [
    { id: Lifeline.FiftyFifty, key: "lifeline5050" },
    { id: Lifeline.ExtraTime, key: "lifelineExtraTime" },
    { id: Lifeline.AskRoom, key: "lifelineAskRoom" },
  ];
  const toggleLifeline = (id: Lifeline, on: boolean): void => {
    const next = on
      ? [...chosen.filter((entry) => entry !== id), id]
      : chosen.filter((entry) => entry !== id);
    quiz.configure({ lifelines: next });
  };
  return (
    <SettingsSection
      label={t("settingsLifelines")}
      note={t("settingsLifelinesNote")}
    >
      {labels.map((lifeline) => (
        <label class="pq-check" key={lifeline.id}>
          <input
            type="checkbox"
            checked={chosen.includes(lifeline.id)}
            onChange={(event) =>
              toggleLifeline(lifeline.id, event.currentTarget.checked)
            }
          />
          {t(lifeline.key)}
        </label>
      ))}
      <label class="pq-check">
        <input
          type="checkbox"
          checked={config.allowInput === true}
          onChange={(event) =>
            quiz.configure({ allowInput: event.currentTarget.checked })
          }
        />
        {t("offerInteractive")}
      </label>
      <label class="pq-check">
        <input
          type="checkbox"
          checked={config.allowNoIdea === true}
          onChange={(event) =>
            quiz.configure({ allowNoIdea: event.currentTarget.checked })
          }
        />
        {t("noIdeaSetting")}
      </label>
      <label class="pq-check">
        <input
          type="checkbox"
          checked={config.askConfidence === true}
          onChange={(event) =>
            quiz.configure({ askConfidence: event.currentTarget.checked })
          }
        />
        {t("confidenceSetting")}
      </label>
      <NumberSetting
        label={t("poolLabel")}
        value={seconds(config.pool)}
        onCommit={(text) => quiz.configure({ pool: fromSeconds(text) })}
      />
      <label class="pq-check">
        <input
          type="checkbox"
          checked={config.balanceDifficulty === true}
          onChange={(event) =>
            quiz.configure({
              balanceDifficulty: event.currentTarget.checked,
            })
          }
        />
        {t("balanceDifficulty")}
      </label>
    </SettingsSection>
  );
}

/** Timers, scoring and lifelines, in that order. */
export function PlaySettings({ quiz }: { readonly quiz: Quiz }): JSX.Element {
  return (
    <>
      <Timers quiz={quiz} />
      <Scoring quiz={quiz} />
      <Play quiz={quiz} />
    </>
  );
}
