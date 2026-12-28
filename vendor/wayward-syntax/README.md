# Wayward Syntax

One plain-text grammar for every tool: quizzes, escape rooms, worksheets, puzzles, game files, themes and lore. No dependencies, no browser.

```ts
import { parse, toData, write } from "@thewaywardmelody/wayward-syntax";
import { schemaFor } from "@thewaywardmelody/wayward-syntax/schemas";

const schema = schemaFor("easter.quiz")!;
const { tree, problems } = parse(text, schema);
toData(tree, schema);
write(tree, schema);
```

| Also exported | Does |
|---|---|
| `fromData` | Plain data back to a tree |
| `questions` | The questions of a file, short form and inheritance applied |
| `translate`, `compare` | Words-only translations, and drift between full copies |
| `reference`, `jsonSchema` | Generated from a schema |
| `refs`, `fences` | Included files and blocks of other tools |

The rules: [grammar](../plan/specs/syntax/grammar.md), [questions](../plan/specs/syntax/questions.md), [tools](../plan/specs/syntax/tools.md). One example per tool is in `examples/`.

`bun test` and `bun run check`.
