import { columnsMessages, dataGridMessages } from "@culmen/core";
import type { ColumnAction } from "@culmen/core/engines/columns";
import type { ColumnMenu } from "@culmen/core/engines/grid";
import { For, Show } from "solid-js";
import { useMessages } from "../locale/locale.tsx";
import { AnchoredMenu } from "../menu/anchored-menu.tsx";
import { Menu } from "../menu/menu.tsx";

export interface DataGridMenuProps {
  anchor: HTMLElement;
  open: boolean;
  isRange: boolean;
  isManyRows: boolean;
  column: ColumnMenu | null;
  finalFocus: () => HTMLElement | undefined;
  onRefer: (kind: "cells" | "rows", event: Event) => void;
  onColumnAction: (action: ColumnAction, event: Event) => void;
  onClose: () => void;
}

const messages = { ...dataGridMessages, ...columnsMessages };

export function DataGridMenu(props: DataGridMenuProps) {
  const { t } = useMessages(messages);
  return (
    <AnchoredMenu
      anchor={props.anchor}
      open={props.open ? "first" : null}
      onClose={() => props.onClose()}
      finalFocus={() => props.finalFocus()}
    >
      <Show
        when={props.column}
        fallback={
          <>
            <Menu.Item onSelect={(event) => props.onRefer("cells", event)}>
              {t(props.isRange ? "dataGrid.referCells" : "dataGrid.refer")}
            </Menu.Item>
            <Menu.Item onSelect={(event) => props.onRefer("rows", event)}>
              {t(props.isManyRows ? "dataGrid.referRows" : "dataGrid.referRow")}
            </Menu.Item>
          </>
        }
      >
        {(column) => (
          <For each={column().choices} keyed={({ id }) => id}>
            {(choice) => (
              <Menu.Item
                disabled={choice().disabled}
                onSelect={(event) => props.onColumnAction(choice().id, event)}
              >
                {t(choice().label)}
              </Menu.Item>
            )}
          </For>
        )}
      </Show>
    </AnchoredMenu>
  );
}
