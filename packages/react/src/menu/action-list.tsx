"use client";

import { useShortcutHint } from "@ui-sdk/react/shortcuts";
import { AnchoredMenu } from "./anchored-menu.tsx";
import { Item } from "./menu.tsx";
import type { ActionListProps, MenuAction } from "./types.ts";

function ActionItem({ item, anchor }: { item: MenuAction; anchor: HTMLButtonElement }) {
  const shortcut = useShortcutHint(item.keys ?? "");
  return (
    <Item
      {...(item.icon === undefined ? {} : { icon: item.icon })}
      aria-keyshortcuts={item.keys ? shortcut.ariaKeyshortcuts : undefined}
      disabled={item.disabled ?? false}
      onSelect={(event) => item.onSelect(event, anchor)}
    >
      {item.label}
    </Item>
  );
}

export function ActionList({ anchor, label, align, items, focus, onClose }: ActionListProps) {
  return (
    <AnchoredMenu anchor={anchor} focus={focus} onClose={onClose} align={align} aria-label={label}>
      {items.map((item) => (
        <ActionItem key={item.id} item={item} anchor={anchor} />
      ))}
    </AnchoredMenu>
  );
}
