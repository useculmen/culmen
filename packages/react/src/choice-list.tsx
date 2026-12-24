"use client";

import type { Choice, ChoiceGroup } from "@culmen/core";
import { memo, type ComponentType, type ReactNode } from "react";
import { useKept } from "./use-kept.ts";

export interface ChoiceListProps {
  entries: readonly (Choice | ChoiceGroup)[];
  option: ComponentType<{ item: Choice }>;
  group: ComponentType<{ label: string; children: ReactNode }>;
}

const Entries = memo(({ entries, option: Option, group: Group }: ChoiceListProps) =>
  entries.map((entry) =>
    "type" in entry ? (
      <Group key={`group ${entry.label}`} label={entry.label}>
        {entry.items.map((item) => (
          <Option key={item.value} item={item} />
        ))}
      </Group>
    ) : (
      <Option key={`choice ${entry.value}`} item={entry} />
    ),
  ),
);

export function ChoiceList({ entries, ...parts }: ChoiceListProps) {
  return <Entries {...parts} entries={useKept(entries)} />;
}
