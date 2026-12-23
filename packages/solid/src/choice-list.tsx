import { For, Show, type Component } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { Choice, ChoiceGroup } from "@culmen/core";

export interface ChoiceListProps {
  entries: readonly (Choice | ChoiceGroup)[];
  option: Component<{ item: Choice }>;
  group: Component<{ label: string; children: JSX.Element }>;
}

const keyOf = (entry: Choice | ChoiceGroup) =>
  "type" in entry ? `group ${entry.label}` : `choice ${entry.value}`;

const asGroup = (entry: Choice | ChoiceGroup) => ("type" in entry ? entry : undefined);

export function ChoiceList(props: ChoiceListProps) {
  return (
    <For each={props.entries} keyed={keyOf}>
      {(entry) => (
        <Show when={asGroup(entry())} fallback={<props.option item={entry() as Choice} />}>
          {(group) => (
            <props.group label={group().label}>
              <For each={group().items} keyed={({ value }) => value}>
                {(item) => <props.option item={item()} />}
              </For>
            </props.group>
          )}
        </Show>
      )}
    </For>
  );
}
