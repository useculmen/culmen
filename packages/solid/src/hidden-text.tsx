import { For, Show } from "solid-js";
import { hasHidden, splitHidden, type TextKind } from "@culmen/core";

export const exactText = (text: () => string, kind: TextKind = "code") => (
  <Show when={hasHidden(text(), kind)} fallback={text()}>
    <For each={splitHidden(text(), kind)} keyed={false}>
      {(part) => (
        <Show when={part().code} fallback={part().text}>
          {(code) => (
            <span class="culmen-code-block__hidden" data-code={code()}>
              {part().text}
            </span>
          )}
        </Show>
      )}
    </For>
  </Show>
);
