import { createSignal, merge, omit, onSettled } from "solid-js";
import type { JSX } from "@solidjs/web";
import { followScroll, scrollToEnd } from "@culmen/core";

export interface ConversationProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "role"> {
  "aria-label": string;
  jumpLabel?: string;
  children?: JSX.Element;
}

export function Conversation(props: ConversationProps) {
  const merged = merge({ jumpLabel: "Jump to latest" } as const, props);
  const rest = omit(merged, "jumpLabel", "class", "children");
  const [away, setAway] = createSignal(false);
  let viewport!: HTMLDivElement;
  let content!: HTMLDivElement;
  onSettled(() => followScroll(viewport, content, (following) => setAway(!following)));
  return (
    <div class={["culmen-conversation", merged.class]} data-scrolled-away={away() ? "" : undefined}>
      <div {...rest} ref={viewport} class="culmen-conversation__viewport" role="log" tabindex="0">
        <div ref={content} class="culmen-conversation__content">
          {merged.children}
        </div>
      </div>
      <button
        class="culmen-conversation__jump"
        type="button"
        hidden={!away()}
        onClick={() => {
          scrollToEnd(viewport);
          viewport.focus({ preventScroll: true });
        }}
      >
        {merged.jumpLabel}
      </button>
    </div>
  );
}
