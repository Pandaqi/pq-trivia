import { SYMBOLS } from "../syntax/symbols";

/** `left :: right`, trimmed. Null when there is no `::`. */
export function pairOf(text: string): [string, string] | null {
  const index = text.indexOf(SYMBOLS.match);
  return index < 0
    ? null
    : [
        text.slice(0, index).trim(),
        text.slice(index + SYMBOLS.match.length).trim(),
      ];
}
