import { For, Show } from "solid-js";
import type { ChangeOrigin } from "@culmen/core";
import { AnchoredMenu, type AnchoredMenuProps } from "../menu/anchored-menu.tsx";
import { Menu } from "../menu/menu.tsx";

export interface PanelMenuItem {
  value: string;
  label: string;
  description?: string | undefined;
  disabled?: boolean | undefined;
}

export interface PanelMenuProps extends Pick<AnchoredMenuProps, "anchor" | "open" | "onClose"> {
  label: string;
  items: readonly PanelMenuItem[];
  value?: string | null | undefined;
  onPick: (value: string, origin: ChangeOrigin) => void;
}

function Label(props: { item: PanelMenuItem }) {
  return (
    <span class="culmen-artifact-panel__option">
      <span>{props.item.label}</span>
      <Show when={props.item.description}>
        <span class="culmen-artifact-panel__option-description">{props.item.description}</span>
      </Show>
    </span>
  );
}

export function PanelMenu(props: PanelMenuProps) {
  return (
    <AnchoredMenu
      class="culmen-artifact-panel__menu"
      anchor={props.anchor}
      open={props.open}
      onClose={props.onClose}
      container={props.anchor.closest<HTMLElement>(".culmen-artifact-panel")}
      aria-label={props.label}
    >
      <Show
        when={props.value !== undefined}
        fallback={
          <For each={props.items} keyed={(item) => item.value}>
            {(item) => (
              <Menu.Item
                value={item().value}
                label={item().label}
                disabled={item().disabled ?? false}
                onSelect={(event) => props.onPick(item().value, { event })}
              >
                <Label item={item()} />
              </Menu.Item>
            )}
          </For>
        }
      >
        <Menu.RadioGroup
          aria-label={props.label}
          value={props.value ?? ""}
          onValueChange={(value, { source, event }) => props.onPick(value, { source, event })}
        >
          <For each={props.items} keyed={(item) => item.value}>
            {(item) => (
              <Menu.RadioItem value={item().value} label={item().label} closeOnSelect>
                <Label item={item()} />
              </Menu.RadioItem>
            )}
          </For>
        </Menu.RadioGroup>
      </Show>
    </AnchoredMenu>
  );
}
