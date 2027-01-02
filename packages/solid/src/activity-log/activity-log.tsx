import {
  createEffect,
  createMemo,
  createUniqueId,
  For,
  omit,
  onSettled,
  Show,
  untrack,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  announce,
  keepEqualItems,
  muteLiveRegion,
  type ActivityEntry,
  type ChangeDetails,
} from "@culmen/core";
import { UndoDeadline } from "../undo-deadline/undo-deadline.tsx";

export interface ActivityLogProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  entries: readonly ActivityEntry[];
  now?: () => number;
  onUndo?: (entry: ActivityEntry, details: ChangeDetails<"undo-press">) => void;
  onExtend?: (entry: ActivityEntry, details: ChangeDetails<"extend-press">) => void;
}

const keyOf = (entry: ActivityEntry) => entry.id ?? entry;

export function ActivityLog(props: ActivityLogProps) {
  const rest = omit(props, "entries", "now", "onUndo", "onExtend", "class");
  const entries = createMemo<readonly ActivityEntry[]>((last) =>
    keepEqualItems(last, props.entries),
  );
  let root!: HTMLDivElement;
  let known = new Set(untrack(entries).map(keyOf));
  onSettled(() => muteLiveRegion(root));
  createEffect(entries, (now) => {
    const added = now.slice(now.findLastIndex((entry) => known.has(keyOf(entry))) + 1);
    known = new Set(now.map(keyOf));
    for (const { title, description, tone } of added) {
      const text = description ? `${title}, ${description}` : title;
      if (tone === "danger") announce(text, { from: root });
      else announce(text, { priority: "whenever", topic: root, from: root });
    }
  });
  return (
    <div
      {...rest}
      ref={[props.ref, (element) => (root = element)]}
      class={["culmen-activity-log", props.class]}
      role="log"
    >
      <ol class="culmen-activity-log__entries">
        <For each={entries()} keyed={keyOf}>
          {(entry) => {
            const titleId = createUniqueId();
            return (
              <li class="culmen-activity-log__entry" data-tone={entry().tone ?? "neutral"}>
                <span class="culmen-activity-log__marker" aria-hidden="true" />
                <span class="culmen-activity-log__title" id={entry().undo && titleId}>
                  {entry().title}
                </span>
                <Show when={entry().time}>
                  <span class="culmen-activity-log__time">
                    {entry().time}
                    <span class="culmen-activity-log__gap">{",\u00a0"}</span>
                  </span>
                </Show>
                <Show when={entry().description}>
                  <span class="culmen-activity-log__description">{entry().description}</span>
                </Show>
                <Show when={entry().undo}>
                  {(undo) => (
                    <UndoDeadline
                      class="culmen-activity-log__undo"
                      aria-labelledby={titleId}
                      {...undo()}
                      now={props.now}
                      onUndo={(_, details) => props.onUndo?.(entry(), details)}
                      onExtend={
                        props.onExtend && ((_, details) => props.onExtend?.(entry(), details))
                      }
                    />
                  )}
                </Show>
              </li>
            );
          }}
        </For>
      </ol>
    </div>
  );
}
