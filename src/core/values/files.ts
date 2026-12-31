/** Which files a quiz may come in. A quiz is plain text, whatever it is called. */

export const QUIZ_SUFFIXES = [".quiz", ".trivia"] as const;
export const TEXT_SUFFIXES = [".md", ".markdown", ".txt", ".text"] as const;

export const QUIZ_ACCEPT = [
  ...QUIZ_SUFFIXES,
  ...TEXT_SUFFIXES,
  ".json",
  "text/plain",
  "text/markdown",
  "application/json",
].join(",");

const ABOUT = /^(readme|license|changelog)\./i;

const endsWithOne = (name: string, suffixes: readonly string[]): boolean =>
  suffixes.some((suffix) => name.toLowerCase().endsWith(suffix));

/** Every ending a quiz may have, without the dot. */
export const ALL_EXTENSIONS: readonly string[] = [...QUIZ_SUFFIXES, ...TEXT_SUFFIXES].map((suffix) => suffix.slice(1));

/** The quiz files of a folder: its own kind first, else its plain text. */
export function quizFileNames(names: readonly string[]): string[] {
  const own = names.filter((name) => endsWithOne(name, QUIZ_SUFFIXES));
  const found =
    own.length > 0
      ? own
      : names.filter(
          (name) => endsWithOne(name, TEXT_SUFFIXES) && !ABOUT.test(name),
        );
  return [...found].sort((a, b) => a.localeCompare(b));
}
