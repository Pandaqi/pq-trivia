/**
 * A theme styles its own quiz, never the page around it.
 *
 * A theme is somebody's plain stylesheet. `body` or `h1` in there means "my
 * quiz", so every selector is pulled inside the player once the sheet is in.
 */

const SCOPE = ".pq-quiz";
/** `html`, `body` and `:root` stand for the whole quiz. */
const PAGE = /^(?::root|html|body)(?![\w-])(?:[.:#[][^\s>+~]*)?\s*/i;

/** A selector list, cut at its own commas only. */
function parts(list: string): string[] {
  const found: string[] = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < list.length; index += 1) {
    const char = list.charAt(index);
    if (char === "(" || char === "[") depth += 1;
    else if (char === ")" || char === "]") depth -= 1;
    else if (char === "," && depth === 0) {
      found.push(list.slice(start, index));
      start = index + 1;
    }
  }
  found.push(list.slice(start));
  return found.map((one) => one.trim());
}

export function scopeSelector(list: string): string {
  return parts(list)
    .map((one) => {
      // Naming a part of the player is already inside it.
      if (one.includes(".pq-")) return one;
      let rest = one;
      while (PAGE.test(rest)) rest = rest.replace(PAGE, "");
      return rest === "" ? SCOPE : `${SCOPE} ${rest}`;
    })
    .join(", ");
}

/** As much of a CSS rule as this needs. Core has no DOM. */
export interface ScopedRule {
  selectorText?: string;
  readonly cssRules?: ArrayLike<ScopedRule>;
  /** Keyframes have one. Their steps are not selectors. */
  readonly name?: string;
}

export function scopeRules(rules: ArrayLike<ScopedRule>): void {
  for (const rule of Array.from(rules)) {
    if (rule.selectorText !== undefined) {
      rule.selectorText = scopeSelector(rule.selectorText);
    } else if (rule.cssRules !== undefined && rule.name === undefined) {
      scopeRules(rule.cssRules);
    }
  }
}
