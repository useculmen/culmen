import { For, Show, createMemo } from "solid-js";
import type { CodeHighlighter, CodeToken } from "@culmen/core";

export const codeToken = (token: () => CodeToken) => (
  <Show when={token().kind} fallback={token().text}>
    <span data-token={token().kind}>{token().text}</span>
  </Show>
);

export function CodeTokens(props: {
  code: string;
  language: string | null | undefined;
  highlight: CodeHighlighter | null;
}) {
  const tokens = createMemo(() =>
    props.highlight && props.language ? props.highlight(props.code, props.language) : null,
  );
  return (
    <Show when={tokens()} fallback={props.code}>
      {(list) => (
        <For each={list()}>
          {(token) =>
            token.kind ? <span data-token={token.kind}>{token.text}</span> : <>{token.text}</>
          }
        </For>
      )}
    </Show>
  );
}
