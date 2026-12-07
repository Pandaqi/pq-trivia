# How we write docs

This is the rule for every page in `docs/`. Read it before you write or edit one.
It wins over any other documentation habit, including whatever an AI assistant
suggests.

## Who we are writing for

Someone who has never programmed. They have never used a terminal, never heard of
a framework, and will not read for an hour. If a sentence only makes sense to a
developer, it belongs in the appendix.

## The order of a page

1. What this thing is, and what you can do with it. Two or three sentences.
2. The shortest path from "I have this" to "it works". Numbered steps, one
   action each.
3. The common tasks, in the order people actually hit them.
4. What goes wrong, and what to do about it.
5. Settings and reference, if there are any.
6. Appendix: how it is built, the stack, the internals, the exceptions, the edge
   cases, the ADRs, the benchmarks.

Every page follows that order. The first screen of a page is never install
commands, a file tree, a config block or an architecture diagram.

## Where things go

| What it is                                   | Where it goes                       |
| -------------------------------------------- | ----------------------------------- |
| What the thing is, first steps, common tasks | The top of the page, and the guides |
| Troubleshooting                              | After the task it belongs to        |
| Every setting and option                     | Reference, near the end             |
| Stack, architecture, ADRs, benchmarks, plans | Appendix, at the very end           |

## Rules

- Start with what the reader wants to do, not with how it is built.
- Assume zero knowledge. Name the button. Say where it is. Explain a word the
  first time it appears.
- Examples before explanation. A small complete example beats three paragraphs
  about it.
- Exceptions and edge cases come after the normal case, never before it.
- Screenshots of the real system wherever a picture beats a paragraph. SVG for
  anything with steps, states or moving parts.
- Short sentences. Active voice. Second person. Contractions are fine.
- No marketing. No slogans. No "seamless", "powerful", "blazing fast", "in
  today's fast-paced world". No emoji. No rhetorical question openers.
- If a page gets long, split it. Never make someone scroll past the part they
  need.
- Moving a page is better than deleting it. Technical text that no longer
  belongs on a front page goes in the appendix, not in the bin.

## Before you commit

- Could someone who has never coded get through the first screen without a
  question?
- Is the first technical detail on the page inside the appendix?
- Is every screenshot current, and of the real system?
