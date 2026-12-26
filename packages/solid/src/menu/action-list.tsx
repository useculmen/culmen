import { For } from "solid-js";
import { useShortcutHint } from "@ui-sdk/solid/shortcuts";
import { AnchoredMenu, type AnchoredMenuProps } from "./anchored-menu.tsx";
import { Menu, type MenuAlign } from "./menu.tsx";
import type { MenuAction } from "./action-menu.tsx";

export interface ActionListProps extends Pick<AnchoredMenuProps, "open" | "onClose"> {
  anchor: HTMLButtonElement;
  label: string;
  align: MenuAlign;
  items: readonly MenuAction[];
}

function ActionItem(props: { item: MenuAction; anchor: HTMLButtonElement }) {
  const shortcut = useShortcutHint(() => props.item.keys ?? "");
  return (
    <Menu.Item
      {...(props.item.icon === undefined ? {} : { icon: props.item.icon })}
      aria-keyshortcuts={props.item.keys ? shortcut.ariaKeyshortcuts() : undefined}
      disabled={props.item.disabled ?? false}
      onSelect={(event) => props.item.onSelect(event, props.anchor)}
    >
      {props.item.label}
    </Menu.Item>
  );
}

export function ActionList(props: ActionListProps) {
  return (
    <AnchoredMenu
      anchor={props.anchor}
      open={props.open}
      onClose={props.onClose}
      align={props.align}
      aria-label={props.label}
    >
      <For each={props.items} keyed={(item) => item.id}>
        {(item) => <ActionItem item={item()} anchor={props.anchor} />}
      </For>
    </AnchoredMenu>
  );
}
