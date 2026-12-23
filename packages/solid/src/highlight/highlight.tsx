import { createMemo, For, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { findMatches, markPassages, type Passage } from "@culmen/core";

export interface HighlightProps extends Omit<JSX.HTMLAttributes<HTMLSpanElement>, "children"> {
  text: string;
  query?: string | readonly string[] | undefined;
  passages?: readonly Passage[] | undefined;
}

export function Highlight(props: HighlightProps) {
  const rest = omit(props, "text", "query", "passages", "class");
  const parts = createMemo(() =>
    markPassages(props.text, [
      ...findMatches(props.text, props.query ?? []),
      ...(props.passages ?? []),
    ]),
  );
  return (
    <span {...rest} class={["culmen-highlight", props.class]}>
      <For each={parts()} keyed={false}>
        {(part) => (
          <Show when={part().marked} fallback={part().text}>
            <mark class="culmen-highlight__mark">{part().text}</mark>
          </Show>
        )}
      </For>
    </span>
  );
}
