import { boardMessages } from "@culmen/core";
import type { BoardColumn } from "@culmen/core/engines/board";
import { createMenuController } from "@ui-sdk/core/menu";
import { createEffect, For, Show } from "solid-js";
import { useMessages } from "../locale/locale.tsx";
import { Menu } from "../menu/menu.tsx";

export interface BoardMenuPlace {
  card: string;
  anchor: HTMLElement;
  columns: readonly BoardColumn[];
  first: boolean;
  last: boolean;
}

export interface BoardMenuProps {
  place: BoardMenuPlace;
  onColumn: (column: string, event: Event) => void;
  onStep: (by: -1 | 1, event: Event) => void;
  onClose: () => void;
  finalFocus: () => HTMLElement | null;
}

export function BoardMenu(props: BoardMenuProps) {
  const { t } = useMessages(boardMessages);
  const alone = () => props.place.first && props.place.last;
  const controller = createMenuController();
  createEffect(
    () => props.place,
    () => {
      void controller.open();
    },
  );
  return (
    <Menu.Root controller={controller} onOpenChange={(open) => !open && props.onClose()}>
      <Menu.Content anchor={props.place.anchor} align="end" finalFocus={() => props.finalFocus()}>
        <For each={props.place.columns} keyed={({ id }) => id}>
          {(column) => (
            <Menu.Item onSelect={(event) => props.onColumn(column().id, event)}>
              {t("board.moveTo", { column: column().label })}
            </Menu.Item>
          )}
        </For>
        <Show when={props.place.columns.length > 0 && !alone()}>
          <Menu.Separator />
        </Show>
        <Show when={props.place.columns.length === 0 && alone()}>
          <Menu.Item disabled>{t("board.nowhere")}</Menu.Item>
        </Show>
        <Show when={!alone()}>
          <Menu.Item disabled={props.place.first} onSelect={(event) => props.onStep(-1, event)}>
            {t("board.moveUp")}
          </Menu.Item>
          <Menu.Item disabled={props.place.last} onSelect={(event) => props.onStep(1, event)}>
            {t("board.moveDown")}
          </Menu.Item>
        </Show>
      </Menu.Content>
    </Menu.Root>
  );
}
