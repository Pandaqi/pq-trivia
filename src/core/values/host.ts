/**
 * What the page around a quiz decides: language, display, motion, sound, fit.
 *
 * What is passed wins over the file and over anything the reader saved here,
 * and the player does not offer it again.
 */

export interface HostSettings {
  /** A language tag. Buttons, and the quiz itself when it has that language. */
  readonly lang?: string;
  readonly display?: "dark" | "light" | "high-contrast";
  readonly motion?: "full" | "still";
  readonly sound?: "on" | "off";
  readonly fit?: "grow" | "window" | "box";
}

export type HostName = keyof HostSettings;

const KNOWN: Readonly<Record<HostName, (value: string) => boolean>> = {
  lang: (value) => /^[a-z]{2,3}([-_][a-z0-9]{2,8})*$/i.test(value),
  display: (value) => ["dark", "light", "high-contrast"].includes(value),
  motion: (value) => value === "full" || value === "still",
  sound: (value) => value === "on" || value === "off",
  fit: (value) => ["grow", "window", "box"].includes(value),
};

export const HOST_NAMES = Object.keys(KNOWN) as readonly HostName[];

/**
 * `next` on top of `host`. A name that is absent or `undefined` stays; `null`
 * or an unknown value gives the setting back to the player.
 */
export function hostSettings(
  next: object,
  host: HostSettings = {},
): HostSettings {
  const out: Record<string, string> = { ...host };
  for (const name of HOST_NAMES) {
    const value = (next as Readonly<Record<string, unknown>>)[name];
    if (value === undefined) continue;
    if (typeof value === "string" && KNOWN[name](value)) {
      out[name] = value;
    } else {
      delete out[name];
    }
  }
  return out as HostSettings;
}
