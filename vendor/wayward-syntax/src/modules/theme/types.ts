// @ts-nocheck
import type { Problem } from "../../core/types.ts";

export type Display = "light" | "dark" | "high-contrast";

export interface ThingLook {
  look?: string[];
  icon?: boolean;
  color?: boolean;
  size?: [number, number];
}

export interface Look {
  tool: string;
  settings?: Record<string, string[]>;
  things?: Record<string, ThingLook>;
  icons?: string[];
  sounds?: string[];
}

export interface Font {
  family: string;
  files: { file: string; style: string }[];
}

export interface Thing {
  look?: string;
  icon?: string;
  color?: string;
  size?: number;
}

export type Found = Problem & { source: number };

export interface Theme {
  name: string;
  display: Display;
  colors: Record<string, string>;
  fonts: Record<string, Font>;
  shape: Record<string, string>;
  art: Record<string, string[]>;
  icons: Record<string, string>;
  sound: Record<string, string>;
  feel: Record<string, string>;
  settings: Record<string, string>;
  things: Record<string, Thing>;
  css?: string;
  code?: string;
  written: string[];
  problems: Found[];
}
