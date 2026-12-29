/** Nothing to show. Say why, kindly. */

import type { JSX } from "preact";
import type { Diagnostic } from "../../../core/syntax/diagnostics";
import { useT } from "../i18n";
import { ProblemRow } from "../components/Problems";

export function MessageScreen({
  title,
  messages,
  waiting = false,
}: {
  readonly title: string;
  readonly messages: readonly Diagnostic[];
  readonly waiting?: boolean | undefined;
}): JSX.Element {
  const t = useT();
  return (
    <main data-thing="panel" class="pq-screen pq-screen-message">
      <header class="pq-header">
        <h1 data-thing="title" class="pq-title" data-pq-heading tabIndex={-1}>
          {title}
        </h1>
      </header>
      {messages.length === 0 && !waiting ? (
        <p class="pq-description">{t("pickFile")}</p>
      ) : null}
      {messages.length === 0 ? null : (
        <ul class="pq-problems">
          {messages.slice(0, 8).map((message, index) => (
            <ProblemRow key={index} diagnostic={message} />
          ))}
        </ul>
      )}
    </main>
  );
}
