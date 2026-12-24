import { For, Show, createMemo } from "solid-js";
import { keepEqual, type CodeHighlighter, type CodeToken } from "@culmen/core";
import { exactText } from "../hidden-text.tsx";

export const codeToken = (token: () => CodeToken) => (
  <Show when={token().kind} fallback={exactText(() => token().text)}>
    <span data-token={token().kind}>{exactText(() => token().text)}</span>
  </Show>
);

export function CodeTokens(props: {
  code: string;
  language: string | null | undefined;
  highlight: CodeHighlighter | null;
}) {
  const tokens = createMemo<readonly CodeToken[] | null>((last) =>
    keepEqual(
      last,
      props.highlight && props.language ? props.highlight(props.code, props.language) : null,
    ),
  );
  return (
    <Show when={tokens()} fallback={exactText(() => props.code)}>
      {(list) => (
        <For each={list()} keyed={false}>
          {(token) => <>{codeToken(token)}</>}
        </For>
      )}
    </Show>
  );
}
