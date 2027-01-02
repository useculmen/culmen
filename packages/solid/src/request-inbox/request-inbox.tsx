import { createEffect, createMemo, createSignal, For, omit, Show, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  requestInboxMessages,
  requestKindIcons,
  createChange,
  rowInPlaceOf,
  type RequestRow,
  type ChangeDetails,
} from "@culmen/core";
import type { RunConnection } from "@culmen/core/engines/runs";
import { changeFrom } from "../change.ts";
import { ConnectionLine } from "../connection-line.tsx";
import { Icon } from "../icon/icon.tsx";
import { LiveRegion } from "../live-region/live-region.tsx";
import { useMessages } from "../locale/locale.tsx";

export type RequestInboxChangeReason = "item-press" | "item-removed";

export interface RequestInboxProps extends Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "children" | "onChange"
> {
  items: readonly RequestRow[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null, details: ChangeDetails<RequestInboxChangeReason>) => void;
  empty?: JSX.Element;
  connection?: RunConnection;
}

const steps: Record<string, (index: number, last: number) => number> = {
  ArrowDown: (index, last) => Math.min(index + 1, last),
  ArrowUp: (index) => Math.max(index - 1, 0),
  Home: () => 0,
  End: (_, last) => last,
};

export function RequestInbox(props: RequestInboxProps) {
  const { t } = useMessages(requestInboxMessages);
  const rest = omit(
    props,
    "items",
    "value",
    "defaultValue",
    "onValueChange",
    "empty",
    "connection",
    "class",
  );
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

  const open = (next: string | null, details: ChangeDetails<RequestInboxChangeReason>) => {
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
      aria-label={t("requestInbox.label")}
      {...rest}
      class={["culmen-request-inbox", props.class]}
      role="group"
    >
      <Show
        when={props.items.length > 0}
        fallback={
          <p
            class="culmen-request-inbox__empty"
            tabindex="-1"
            ref={emptyText}
            onFocus={() => setFocused(null)}
            onBlur={() => setFocused(undefined)}
          >
            {props.empty ?? t("requestInbox.empty")}
          </p>
        }
      >
        <ul
          class="culmen-request-inbox__list"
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
              <li class="culmen-request-inbox__item">
                <button
                  class="culmen-request-inbox__row"
                  type="button"
                  tabindex={tabStop() === item().id ? 0 : -1}
                  aria-current={value() === item().id ? "true" : undefined}
                  onFocus={() => setFocused(item().id)}
                  onClick={(event) => {
                    if (value() !== item().id) open(item().id, changeFrom("item-press", event));
                  }}
                >
                  <Icon
                    class="culmen-request-inbox__icon"
                    icon={requestKindIcons[item().kind]}
                    size="sm"
                    decorative
                  />
                  <span class="culmen-request-inbox__content">
                    <span class="culmen-request-inbox__title">{item().title}</span>
                    <Show when={item().description}>
                      <span class="culmen-request-inbox__description">{item().description}</span>
                    </Show>
                    <span class="culmen-request-inbox__meta">
                      <span class="culmen-request-inbox__kind">
                        {t(`requestInbox.${item().kind}`)}
                      </span>
                      <Show when={item().agent}>
                        <span class="culmen-request-inbox__agent">{item().agent}</span>
                      </Show>
                      <Show when={item().note}>
                        <span class="culmen-request-inbox__note">{item().note}</span>
                      </Show>
                    </span>
                    <Show when={(item().blocks ?? 0) > 0}>
                      <span class="culmen-request-inbox__blocks">
                        {t("requestInbox.blocks", { count: item().blocks! })}
                      </span>
                    </Show>
                  </span>
                </button>
              </li>
            )}
          </For>
        </ul>
      </Show>
      <ConnectionLine class="culmen-request-inbox__connection" connection={props.connection} />
      <LiveRegion
        politeness="assertive"
        level="quiet"
        topic={arrived()?.count === 1 ? `request:${arrived()!.title}` : undefined}
      >
        <Show when={arrived()} keyed>
          {({ count, title }) => (
            <span>
              {count === 1
                ? t("requestInbox.arrived", { title })
                : t("requestInbox.arrivedMany", { count })}
            </span>
          )}
        </Show>
      </LiveRegion>
    </div>
  );
}
