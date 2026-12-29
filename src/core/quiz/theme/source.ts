import {
  folderOf,
  readTheme as readChain,
  themeFile as chainFile,
  type ReadText,
  type ThemeSource,
} from "@thewaywardmelody/wayward-syntax/theme/load";

/** Which files make a theme. Reading them is the caller's work. */

export { folderOf, type ReadText, type ThemeSource };

const SHEET = /\.css(?:[?#].*)?$/i;

export function isStylesheet(value: string): boolean {
  return SHEET.test(value.trim());
}

/** A name lives under the theme folder; a value with a slash is a path. */
export function themeFile(value: string, root = "themes/"): string {
  return isStylesheet(value) ? value.trim() : chainFile(value, root);
}

export async function readTheme(
  value: string,
  read: ReadText,
  root = "themes/",
): Promise<ThemeSource | null> {
  const start = themeFile(value, root);
  if (!isStylesheet(start)) return readChain(start, read, root);
  const name = start.slice(folderOf(start).length);
  return { texts: [`css => ${name}`], folders: [""], files: [start] };
}
