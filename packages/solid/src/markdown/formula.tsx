import { createEffect, createMemo, onSettled, Show } from "solid-js";
import { drawMath, watchScrollStop, type MathLoader } from "@culmen/core";
import type { MarkdownMath } from "@culmen/core/markdown";
import type { Loader } from "./loader.ts";

export function Formula(props: { node: MarkdownMath; math: Loader<MathLoader>; block?: boolean }) {
  let element: HTMLSpanElement | undefined;
  const text = createMemo(() => props.node.text);
  const isDisplay = createMemo(() => props.node.display);
  const isOpen = createMemo(() => Boolean(props.node.open));
  const drawn = createMemo(() => {
    const math = props.math.loaded();
    return math && !isOpen() ? drawMath(math.default, text(), isDisplay()) : undefined;
  });
  const isInvalid = createMemo(() => drawn() === null);
  onSettled(() => props.math.load());
  createEffect(drawn, (math) => (math && element ? watchScrollStop(element) : undefined));
  const code = () => <code data-language="math">{props.node.source}</code>;
  return (
    <Show
      when={!isInvalid()}
      fallback={
        <Show when={props.block} fallback={code()}>
          <pre tabindex="0">{code()}</pre>
        </Show>
      }
    >
      <span
        ref={element}
        class="culmen-markdown__formula"
        data-display={isDisplay() ? "" : undefined}
      >
        {drawn() ?? props.node.source}
      </span>
    </Show>
  );
}
