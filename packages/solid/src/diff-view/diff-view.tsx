import { createMemo, For, omit, Show } from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";
import { parseDiff, type DiffLineKind } from "@culmen/core";

export interface DiffViewProps extends Omit<JSX.HTMLAttributes<HTMLElement>, "children"> {
  patch: string;
  fileName?: string | undefined;
}

const tags: Record<DiffLineKind, "span" | "ins" | "del"> = {
  hunk: "span",
  context: "span",
  add: "ins",
  remove: "del",
};

const markers: Record<DiffLineKind, string> = { hunk: "", context: "", add: "+", remove: "-" };

export function DiffView(props: DiffViewProps) {
  const rest = omit(props, "patch", "fileName", "class");
  const diff = createMemo(() => parseDiff(props.patch));
  return (
    <figure {...rest} class={["culmen-diff-view", props.class]}>
      <figcaption class="culmen-diff-view__header">
        <Show when={props.fileName}>
          <span class="culmen-diff-view__file">{props.fileName}</span>
        </Show>
        <span class="culmen-diff-view__stats">
          <span class="culmen-diff-view__added">+{diff().additions}</span>
          <span class="culmen-diff-view__removed">−{diff().deletions}</span>
        </span>
      </figcaption>
      <pre class="culmen-diff-view__pre" tabindex="0">
        <code class="culmen-diff-view__code">
          <For each={diff().lines}>
            {(line) => (
              <Dynamic
                component={tags[line.kind]}
                class="culmen-diff-view__line"
                data-kind={line.kind}
              >
                <span class="culmen-diff-view__number" aria-hidden="true">
                  {line.oldNumber}
                </span>
                <span class="culmen-diff-view__number" aria-hidden="true">
                  {line.newNumber}
                </span>
                <span class="culmen-diff-view__marker">{markers[line.kind]}</span>
                <span class="culmen-diff-view__text">{line.text}</span>
              </Dynamic>
            )}
          </For>
        </code>
      </pre>
    </figure>
  );
}
