import { createEffect, createMemo, For, omit, onSettled, Show, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import { announce, keepEqualItems, muteLiveRegion, type ActivityEntry } from "@culmen/core";

export interface ActivityLogProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
  entries: readonly ActivityEntry[];
}

export function ActivityLog(props: ActivityLogProps) {
  const rest = omit(props, "entries", "class");
  const entries = createMemo<readonly ActivityEntry[]>((last) =>
    keepEqualItems(last, props.entries),
  );
  let root!: HTMLDivElement;
  let known = untrack(entries);
  onSettled(() => muteLiveRegion(root));
  createEffect(entries, (now) => {
    const added = now.slice(now.findLastIndex((entry) => known.includes(entry)) + 1);
    known = now;
    for (const { title, detail, tone } of added) {
      const text = detail ? `${title}, ${detail}` : title;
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
        <For each={entries()}>
          {(entry) => (
            <li class="culmen-activity-log__entry" data-tone={entry.tone ?? "neutral"}>
              <span class="culmen-activity-log__marker" aria-hidden="true" />
              <span class="culmen-activity-log__title">{entry.title}</span>
              <Show when={entry.time}>
                <span class="culmen-activity-log__time">
                  {entry.time}
                  <span class="culmen-activity-log__gap">{",\u00a0"}</span>
                </span>
              </Show>
              <Show when={entry.detail}>
                <span class="culmen-activity-log__detail">{entry.detail}</span>
              </Show>
            </li>
          )}
        </For>
      </ol>
    </div>
  );
}
