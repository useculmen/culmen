import { createEffect, createMemo, createSignal, For, omit, Show, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  attentionInboxMessages,
  createChange,
  rowInPlaceOf,
  type AttentionKind,
  type AttentionRow,
  type ChangeDetails,
} from "@culmen/core";
import { approvalIcon, helpIcon, type IconSource } from "@culmen/icons";
import { changeFrom } from "../change.ts";
import { Icon } from "../icon/icon.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { useMessages } from "../locale/locale.tsx";

export type AttentionInboxChangeReason = "item-press" | "item-removed";

export interface AttentionInboxProps extends Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "children" | "onChange"
> {
  items: readonly AttentionRow[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (
    value: string | null,
    details: ChangeDetails<AttentionInboxChangeReason>,
  ) => void;
  empty?: JSX.Element;
}

const kindIcons: Record<AttentionKind, IconSource> = { approval: approvalIcon, question: helpIcon };

const steps: Record<string, (index: number, last: number) => number> = {
  ArrowDown: (index, last) => Math.min(index + 1, last),
  ArrowUp: (index) => Math.max(index - 1, 0),
  Home: () => 0,
  End: (_, last) => last,
};

export function AttentionInbox(props: AttentionInboxProps) {
  const { t } = useMessages(attentionInboxMessages);
  const rest = omit(props, "items", "value", "defaultValue", "onValueChange", "empty", "class");
  const [own, setOwn] = createSignal<string | null>(untrack(() => props.defaultValue ?? null));
  const [focused, setFocused] = createSignal<string | null>();
  const [arrived, setArrived] = createSignal<{ count: number; title: string }>();
  let list: HTMLUListElement | undefined;
  let emptyText: HTMLParagraphElement | undefined;

  const value = () => (props.value === undefined ? own() : props.value);
  const ids = createMemo(() => props.items.map(({ id }) => id));
  const tabStop = createMemo(
    () => [focused(), value()].find((id) => id != null && ids().includes(id)) ?? ids()[0],
  );

  const rows = () => [...(list?.querySelectorAll("button") ?? [])];
  const rowOf = (id: string | null) => (id === null ? undefined : rows()[ids().indexOf(id)]);

  const open = (next: string | null, details: ChangeDetails<AttentionInboxChangeReason>) => {
    props.onValueChange?.(next, details);
    if (!details.canceled) setOwn(next);
  };

  let shown = untrack(ids);
  createEffect(
    () => ({ items: props.items, now: ids(), current: value(), focus: focused() }),
    ({ items, now, current, focus }) => {
      const before = shown;
      shown = now;
      const left = (id: string | null | undefined): id is string =>
        id != null && before.includes(id) && !now.includes(id);
      const added = items.filter(({ id }) => !before.includes(id));
      if (added.length > 0) setArrived({ count: added.length, title: added[0]!.title });
      else if (before.some(left)) setArrived(undefined);
      if (left(current)) open(rowInPlaceOf(current, before, now), createChange("item-removed"));
      if (focus === null && now.length > 0) {
        queueMicrotask(() => {
          setFocused(undefined);
          if (document.activeElement === document.body) rows()[ids().indexOf(tabStop()!)]?.focus();
        });
        return;
      }
      if (!left(focus)) return;
      queueMicrotask(() => {
        if (document.activeElement !== document.body) return;
        const opened = focus === current ? rowOf(value()) : undefined;
        (opened ?? rowOf(rowInPlaceOf(focus, before, now)) ?? emptyText)?.focus();
      });
    },
  );

  const move = (event: KeyboardEvent & { currentTarget: HTMLUListElement }) => {
    const step = steps[event.key];
    if (!step || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const all = rows();
    const index = all.findIndex((row) => row === event.target);
    if (index === -1) return;
    event.preventDefault();
    all[step(index, all.length - 1)]!.focus();
  };

  return (
    <div
      aria-label={t("attentionInbox.label")}
      {...rest}
      class={["culmen-attention-inbox", props.class]}
      role="group"
    >
      <Show
        when={props.items.length > 0}
        fallback={
          <p
            class="culmen-attention-inbox__empty"
            tabindex="-1"
            ref={emptyText}
            onFocus={() => setFocused(null)}
            onBlur={() => setFocused(undefined)}
          >
            {props.empty ?? t("attentionInbox.empty")}
          </p>
        }
      >
        <ul
          class="culmen-attention-inbox__list"
          ref={list}
          onKeyDown={move}
          onFocusOut={(event) => {
            const next = event.relatedTarget;
            if (!(next instanceof Node && event.currentTarget.contains(next)))
              setFocused(undefined);
          }}
        >
          <For each={props.items} keyed={(item) => item.id}>
            {(item) => (
              <li class="culmen-attention-inbox__item">
                <button
                  class="culmen-attention-inbox__row"
                  type="button"
                  tabindex={tabStop() === item().id ? 0 : -1}
                  aria-current={value() === item().id ? "true" : undefined}
                  onFocus={() => setFocused(item().id)}
                  onClick={(event) => {
                    if (value() !== item().id) open(item().id, changeFrom("item-press", event));
                  }}
                >
                  <Icon
                    class="culmen-attention-inbox__icon"
                    icon={kindIcons[item().kind]}
                    size="sm"
                    decorative
                  />
                  <span class="culmen-attention-inbox__content">
                    <span class="culmen-attention-inbox__title">{item().title}</span>
                    <Show when={item().detail}>
                      <span class="culmen-attention-inbox__detail">{item().detail}</span>
                    </Show>
                    <span class="culmen-attention-inbox__meta">
                      <span class="culmen-attention-inbox__kind">
                        {t(`attentionInbox.${item().kind}`)}
                      </span>
                      <Show when={item().agent}>
                        <span class="culmen-attention-inbox__agent">{item().agent}</span>
                      </Show>
                      <Show when={item().note}>
                        <span class="culmen-attention-inbox__note">{item().note}</span>
                      </Show>
                    </span>
                    <Show when={(item().blocks ?? 0) > 0}>
                      <span class="culmen-attention-inbox__blocks">
                        {t("attentionInbox.blocks", { count: item().blocks! })}
                      </span>
                    </Show>
                  </span>
                </button>
              </li>
            )}
          </For>
        </ul>
      </Show>
      <LiveRegion>
        <Show when={arrived()} keyed>
          {({ count, title }) => (
            <span>
              {count === 1
                ? t("attentionInbox.arrived", { title })
                : t("attentionInbox.arrivedMany", { count })}
            </span>
          )}
        </Show>
      </LiveRegion>
    </div>
  );
}
