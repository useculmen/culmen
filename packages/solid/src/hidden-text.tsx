import { For, Show } from "solid-js";
import { hasHidden, splitHidden } from "@culmen/core";

export const exactText = (text: () => string) => (
  <Show when={hasHidden(text())} fallback={text()}>
    <For each={splitHidden(text())} keyed={false}>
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
