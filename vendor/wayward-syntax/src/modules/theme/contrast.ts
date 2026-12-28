// @ts-nocheck
import { problem } from "../../core/text.ts";
import type { Node, Problem } from "../../core/types.ts";

function light(color: string): number | undefined {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color)?.[1];
  if (!hex) return undefined;
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(full.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export function contrast(one: string, two: string): number | undefined {
  const a = light(one);
  const b = light(two);
  if (a === undefined || b === undefined) return undefined;
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const PAIRS: [string, string, number][] = [
  ["ink", "paper", 4.5],
  ["ink", "surface", 4.5],
  ["accent", "paper", 3],
];

export function checkContrast(node: Node): Problem[] {
  const value = (key: string) => node.settings.find((s) => s.key === key);
  return PAIRS.flatMap(([front, back, least]) => {
    const a = value(front);
    const b = value(back);
    const ratio = a && b ? contrast(a.value, b.value) : undefined;
    if (ratio === undefined || ratio >= least) return [];
    return [problem(a!.line, `The contrast of ${front} on ${back} is ${ratio.toFixed(1)}, below ${least}`, `Make ${front} lighter or darker than ${back}`, "warning")];
  });
}
