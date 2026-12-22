import { For, createMemo, createSignal, merge, omit, onCleanup, onSettled } from "solid-js";
import type { JSX } from "@solidjs/web";
import { conversationMessages, followScroll, scrollToEnd, windowConversation } from "@culmen/core";
import { useMessages } from "../locale/locale.tsx";

export interface ConversationWindowProps<T> extends Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "role" | "children"
> {
  "aria-label": string;
  items: readonly T[];
  itemKey: (item: T) => string;
  children: (item: T) => JSX.Element;
  estimateSize?: number;
  overscan?: number;
  jumpLabel?: string;
}

function Item(props: {
  key: string;
  observe: (element: HTMLElement) => () => void;
  children: JSX.Element;
}) {
  let element!: HTMLDivElement;
  onSettled(() => props.observe(element));
  return (
    <div ref={element} class="culmen-conversation-window__item" data-key={props.key}>
      {props.children}
    </div>
  );
}

export function ConversationWindow<T>(props: ConversationWindowProps<T>) {
  const { t } = useMessages(conversationMessages);
  const merged = merge({ estimateSize: 96, overscan: 4 } as const, props);
  const rest = omit(
    merged,
    "items",
    "itemKey",
    "children",
    "estimateSize",
    "overscan",
    "jumpLabel",
    "class",
  );
  const [away, setAway] = createSignal(false);
  const [view, setView] = createSignal({ top: 0, size: 0, gap: 0 });
  const [measured, setMeasured] = createSignal<ReadonlyMap<string, number>>(new Map());
  let viewport!: HTMLDivElement;
  let content!: HTMLDivElement;

  const range = createMemo(() => {
    const sizes = measured();
    const { top, size, gap } = view();
    return windowConversation(
      merged.items.map((item) => sizes.get(merged.itemKey(item)) ?? merged.estimateSize),
      gap,
      top,
      size,
      merged.overscan,
    );
  });
  const visible = createMemo(() => merged.items.slice(range().start, range().end));

  const read = () =>
    setView({
      top: viewport.scrollTop,
      size: viewport.clientHeight,
      gap: parseFloat(getComputedStyle(content).rowGap) || 0,
    });

  const pending = new Map<string, number>();
  let scheduled = 0;
  const commit = () => {
    scheduled = 0;
    const updates = [...pending];
    pending.clear();
    setMeasured((current) => new Map([...current, ...updates]));
  };
  let sizes: ResizeObserver | undefined;
  const observe = (element: HTMLElement) => {
    sizes ??= new ResizeObserver((entries) => {
      for (const entry of entries)
        pending.set(
          (entry.target as HTMLElement).dataset["key"]!,
          entry.borderBoxSize[0]!.blockSize,
        );
      scheduled ||= requestAnimationFrame(commit);
    });
    const observer = sizes;
    observer.observe(element);
    return () => observer.unobserve(element);
  };
  onCleanup(() => {
    sizes?.disconnect();
    if (scheduled) cancelAnimationFrame(scheduled);
  });

  onSettled(() => {
    const stop = followScroll(viewport, content, (following) => setAway(!following));
    const box = new ResizeObserver(read);
    box.observe(viewport);
    read();
    viewport.addEventListener("scroll", read, { passive: true });
    return () => {
      stop();
      box.disconnect();
      viewport.removeEventListener("scroll", read);
    };
  });

  return (
    <div
      class={["culmen-conversation", "culmen-conversation-window", merged.class]}
      data-scrolled-away={away() ? "" : undefined}
    >
      <div {...rest} ref={viewport} class="culmen-conversation__viewport" role="log" tabindex="0">
        <div
          ref={content}
          class="culmen-conversation__content"
          style={
            range().before + range().after > 0
              ? {
                  "--culmen-conversation-window-before": `${range().before}px`,
                  "--culmen-conversation-window-after": `${range().after}px`,
                }
              : undefined
          }
        >
          <For each={visible()} keyed={(item) => merged.itemKey(item)}>
            {(item) => (
              <Item key={merged.itemKey(item())} observe={observe}>
                {merged.children(item())}
              </Item>
            )}
          </For>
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
        {merged.jumpLabel ?? t("conversation.jump")}
      </button>
    </div>
  );
}
