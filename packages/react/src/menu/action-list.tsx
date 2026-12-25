"use client";

import { AnchoredMenu } from "./anchored-menu.tsx";
import { Item } from "./menu.tsx";
import type { ActionListProps } from "./types.ts";

export function ActionList({ anchor, label, align, items, focus, onClose }: ActionListProps) {
  return (
    <AnchoredMenu anchor={anchor} focus={focus} onClose={onClose} align={align} aria-label={label}>
      {items.map((item) => (
        <Item
          key={item.id}
          {...(item.icon === undefined ? {} : { icon: item.icon })}
          disabled={item.disabled ?? false}
          onSelect={(event) => item.onSelect(event, anchor)}
        >
          {item.label}
        </Item>
      ))}
    </AnchoredMenu>
  );
}
