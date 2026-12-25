import { whiteboardMessages } from "@culmen/core";
import {
  whiteboardMenu,
  type WhiteboardItem,
  type WhiteboardMenuAction,
  type WhiteboardPoint,
} from "@culmen/core/engines/whiteboard";
import { createMenuController } from "@ui-sdk/core/menu";
import { createEffect, For, Show } from "solid-js";
import { useMessages } from "../locale/locale.tsx";
import { Menu } from "../menu/menu.tsx";

export interface WhiteboardMenuProps {
  place: { anchor: HTMLElement | WhiteboardPoint };
  items: readonly WhiteboardItem[];
  onAct: (action: WhiteboardMenuAction, event: Event) => void;
  onEdit: () => void;
  onRemove: (event: Event) => void;
  onClose: () => void;
  finalFocus: () => HTMLElement | null;
}

export function WhiteboardMenu(props: WhiteboardMenuProps) {
  const { t } = useMessages(whiteboardMessages);
  const controller = createMenuController();
  createEffect(
    () => props.place,
    () => {
      void controller.open();
    },
  );
  return (
    <Menu.Root controller={controller} onOpenChange={(open) => !open && props.onClose()}>
      <Menu.Content anchor={props.place.anchor} align="start" finalFocus={() => props.finalFocus()}>
        <Show when={props.items.length === 1}>
          <Menu.Item onSelect={() => props.onEdit()}>{t("whiteboard.write")}</Menu.Item>
        </Show>
        <For each={whiteboardMenu(props.items)} keyed={(submenu) => submenu.label}>
          {(submenu) => (
            <Menu.Sub>
              <Menu.SubTrigger>{t(submenu().label)}</Menu.SubTrigger>
              <Menu.SubContent>
                <For each={submenu().items} keyed={(item) => item.label}>
                  {(item) => (
                    <Menu.Item
                      closeOnSelect={!submenu().staysOpen}
                      onSelect={(event) => props.onAct(item().action, event)}
                    >
                      {t(item().label)}
                    </Menu.Item>
                  )}
                </For>
              </Menu.SubContent>
            </Menu.Sub>
          )}
        </For>
        <Menu.Separator />
        <Menu.Item destructive onSelect={(event) => props.onRemove(event)}>
          {t("whiteboard.remove")}
        </Menu.Item>
      </Menu.Content>
    </Menu.Root>
  );
}
