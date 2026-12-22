import { shortcuts as registry } from "@ui-sdk/solid/shortcuts";
import { For, omit } from "solid-js";
import type { JSX } from "@solidjs/web";

export interface ShortcutListEntry {
  description: string;
  hint: string;
}

export interface ShortcutListProps extends Omit<JSX.HTMLAttributes<HTMLDListElement>, "children"> {
  shortcuts?: readonly ShortcutListEntry[];
}

const registered = (): ShortcutListEntry[] =>
  registry
    .list()
    .flatMap(({ description, hint }) => (description === undefined ? [] : [{ description, hint }]));

export function ShortcutList(props: ShortcutListProps) {
  const rest = omit(props, "shortcuts", "class");
  return (
    <dl {...rest} class={["culmen-shortcut-list", props.class]}>
      <For each={props.shortcuts ?? registered()} keyed={false}>
        {(entry) => (
          <div class="culmen-shortcut-list__item">
            <dt class="culmen-shortcut-list__description">{entry().description}</dt>
            <dd class="culmen-shortcut-list__keys">
              <kbd class="culmen-kbd">{entry().hint}</kbd>
            </dd>
          </div>
        )}
      </For>
    </dl>
  );
}
