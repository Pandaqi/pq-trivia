/** Which files make a theme. Reading them is the caller's work. */

export interface ThemeSource {
  /** The chain of `extends`, the oldest first. */
  readonly texts: readonly string[];
  /** The folder of each text, seen from the folder of the theme itself. */
  readonly folders: readonly string[];
  readonly files: readonly string[];
}

export type ReadText = (path: string) => Promise<string | null>;

const CHAIN_LIMIT = 6;
const EXTENDS = /^extends\s*=>\s*(.+?)\s*$/m;
const SHEET = /\.css(?:[?#].*)?$/i;
const THEME = /\.theme(?:[?#].*)?$/i;
const UP = /(^|\/)(?!\.\.(?:\/|$))[^/:]+\/\.\.(?:\/|$)/;

export function isStylesheet(value: string): boolean {
  return SHEET.test(value.trim());
}

/** A name lives under the theme folder; a value with a slash is a path. */
export function themeFile(value: string, root = "themes/"): string {
  const wanted = value.trim();
  if (SHEET.test(wanted) || THEME.test(wanted)) return wanted;
  const folder = wanted.replace(/\/+$/, "");
  const name = folder.slice(folder.lastIndexOf("/") + 1);
  return `${wanted.includes("/") ? "" : root}${folder}/${name}.theme`;
}

function tidy(path: string): string {
  let out = path.replace(/(^|\/)(\.\/)+/g, "$1");
  while (UP.test(out)) out = out.replace(UP, "$1");
  return out.replace(/\/$/, "");
}

export function folderOf(path: string): string {
  return path.slice(0, path.lastIndexOf("/") + 1);
}

export async function readTheme(
  value: string,
  read: ReadText,
  root = "themes/",
): Promise<ThemeSource | null> {
  const start = themeFile(value, root);
  if (SHEET.test(start)) {
    const name = start.slice(folderOf(start).length);
    return { texts: [`css => ${name}`], folders: [""], files: [start] };
  }
  const texts: string[] = [];
  const folders: string[] = [];
  const files: string[] = [];
  let path = start;
  let folder = "";
  while (texts.length < CHAIN_LIMIT && !files.includes(path)) {
    const text = await read(path);
    if (text === null) break;
    texts.unshift(text);
    folders.unshift(folder);
    files.unshift(path);
    const parent = EXTENDS.exec(text)?.[1];
    if (parent === undefined) break;
    folder = tidy(`${folder === "" ? "" : `${folder}/`}${folderOf(parent)}`);
    path = tidy(`${folderOf(path)}${parent}`);
  }
  return texts.length === 0 ? null : { texts, folders, files };
}
