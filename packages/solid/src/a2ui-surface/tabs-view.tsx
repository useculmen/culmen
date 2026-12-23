import { For } from "solid-js";
import { toA2uiText as text } from "@culmen/core/adapters/a2ui";
import { Tabs } from "../tabs/tabs.tsx";
import { accessibleName, records } from "./node.ts";
import type { A2uiRendererProps } from "./surface.tsx";

export function TabsView(props: A2uiRendererProps) {
  const tabs = () => records(props.node.props["tabs"]);
  return (
    <Tabs.Root class="culmen-a2ui-surface__tabs" defaultValue="0">
      <Tabs.List aria-label={accessibleName(props.node) ?? ""}>
        <For each={tabs()} keyed={false}>
          {(tab, index) => <Tabs.Tab value={String(index)}>{text(tab()["title"])}</Tabs.Tab>}
        </For>
      </Tabs.List>
      <For each={tabs()} keyed={false}>
        {(_, index) => (
          <Tabs.Panel value={String(index)}>{props.slot(`tabs/${index}/child`)}</Tabs.Panel>
        )}
      </For>
    </Tabs.Root>
  );
}
