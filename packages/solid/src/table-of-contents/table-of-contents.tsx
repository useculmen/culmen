import { createEffect, createMemo, createSignal, For, omit, onCleanup, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  tableOfContentsMessages,
  watchHeadings,
  type ChangeDetails,
  type TocItem,
} from "@culmen/core";
import { changeFrom } from "../change.ts";
import { useMessages } from "../locale/locale.tsx";

export interface TableOfContentsProps extends Omit<JSX.HTMLAttributes<HTMLElement>, "children"> {
  items: readonly TocItem[];
  current?: string | null;
  defaultCurrent?: string | null;
  onCurrentChange?: (id: string | null, details: ChangeDetails<"scroll" | "item-press">) => void;
}

export function TableOfContents(props: TableOfContentsProps) {
  const { t } = useMessages(tableOfContentsMessages);
  const rest = omit(props, "items", "current", "defaultCurrent", "onCurrentChange", "class");
  const [own, setOwn] = createSignal(untrack(() => props.defaultCurrent ?? null));
  const current = createMemo(() => (props.current === undefined ? own() : props.current));
  let watcher: ReturnType<typeof watchHeadings> | undefined;
  createEffect(
    () => props.items.map(({ id }) => id),
    (ids) => {
      watcher ??= watchHeadings(
        (id, event) => {
          const details = changeFrom(event ? "item-press" : "scroll", event);
          props.onCurrentChange?.(id, details);
          if (!details.canceled) setOwn(id);
        },
        () => untrack(current),
      );
      watcher.follow(ids);
    },
  );
  onCleanup(() => watcher?.stop());
  return (
    <nav
      aria-label={t("tableOfContents.label")}
      {...rest}
      class={["culmen-table-of-contents", props.class]}
    >
      <ol class="culmen-table-of-contents__list">
        <For each={props.items} keyed={({ id }) => id}>
          {(item) => (
            <li class="culmen-table-of-contents__item">
              <a
                class="culmen-table-of-contents__link"
                href={`#${item().id}`}
                aria-current={current() === item().id ? "location" : undefined}
                data-level={item().level ?? 1}
              >
                {item().label}
              </a>
            </li>
          )}
        </For>
      </ol>
    </nav>
  );
}
