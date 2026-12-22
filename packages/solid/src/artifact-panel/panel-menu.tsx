import { createMenuController } from "@ui-sdk/solid/menu";
import { createEffect, For, Show } from "solid-js";
import type { ChangeOrigin } from "@culmen/core";
import { Menu } from "../menu/menu.tsx";

export interface PanelMenuItem {
  value: string;
  label: string;
  detail?: string | undefined;
  disabled?: boolean | undefined;
}

export type PanelMenuFocus = "first" | "last" | "popup";

export interface PanelMenuProps {
  anchor: HTMLElement;
  label: string;
  items: readonly PanelMenuItem[];
  value?: string | null | undefined;
  open: PanelMenuFocus | null;
  onClose: () => void;
  onPick: (value: string, origin: ChangeOrigin) => void;
}

function Label(props: { item: PanelMenuItem }) {
  return (
    <span class="culmen-artifact-panel__option">
      <span>{props.item.label}</span>
      <Show when={props.item.detail}>
        <span class="culmen-artifact-panel__option-detail">{props.item.detail}</span>
      </Show>
    </span>
  );
}

export function PanelMenu(props: PanelMenuProps) {
  const controller = createMenuController();
  createEffect(
    () => props.open,
    (focus) => {
      if (focus) void controller.open({ focus });
      else controller.close();
    },
  );
  return (
    <Menu.Root controller={controller} onOpenChange={(open) => !open && props.onClose()}>
      <Menu.Content
        class="culmen-artifact-panel__menu"
        anchor={props.anchor}
        container={props.anchor.closest<HTMLElement>(".culmen-artifact-panel")}
        finalFocus={() => props.anchor}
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
      </Menu.Content>
    </Menu.Root>
  );
}
