"use client";

import { toA2uiText as text } from "@culmen/core/adapters/a2ui";
import { Tabs } from "../tabs/index.ts";
import { accessibleName, records } from "./node.ts";
import type { A2uiRendererProps } from "./types.ts";

export function TabsView({ node, slot }: A2uiRendererProps) {
  const tabs = records(node.props["tabs"]);
  return (
    <Tabs.Root className="culmen-a2ui-surface__tabs" defaultValue="0">
      <Tabs.List aria-label={accessibleName(node) ?? ""}>
        {tabs.map((tab, index) => (
          <Tabs.Tab key={index} value={String(index)}>
            {text(tab["title"])}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {tabs.map((_, index) => (
        <Tabs.Panel key={index} value={String(index)}>
          {slot(`tabs/${index}/child`)}
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
}
