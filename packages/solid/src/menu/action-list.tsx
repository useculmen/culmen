import { For } from "solid-js";
import { AnchoredMenu, type AnchoredMenuProps } from "./anchored-menu.tsx";
import { Menu, type MenuAlign } from "./menu.tsx";
import type { MenuAction } from "./action-menu.tsx";

export interface ActionListProps extends Pick<AnchoredMenuProps, "open" | "onClose"> {
  anchor: HTMLButtonElement;
  label: string;
  align: MenuAlign;
  items: readonly MenuAction[];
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
        {(item) => (
          <Menu.Item
            {...(item().icon === undefined ? {} : { icon: item().icon! })}
            disabled={item().disabled ?? false}
            onSelect={(event) => item().onSelect(event, props.anchor)}
          >
            {item().label}
          </Menu.Item>
        )}
      </For>
    </AnchoredMenu>
  );
}
