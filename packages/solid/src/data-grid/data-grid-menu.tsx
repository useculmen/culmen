import { dataGridMessages } from "@culmen/core";
import { useMessages } from "../locale/locale.tsx";
import { AnchoredMenu } from "../menu/anchored-menu.tsx";
import { Menu } from "../menu/menu.tsx";

export interface DataGridMenuProps {
  anchor: HTMLElement;
  open: boolean;
  isRange: boolean;
  isManyRows: boolean;
  onRefer: (kind: "cells" | "rows", event: Event) => void;
  onClose: () => void;
}

export function DataGridMenu(props: DataGridMenuProps) {
  const { t } = useMessages(dataGridMessages);
  return (
    <AnchoredMenu
      anchor={props.anchor}
      open={props.open ? "first" : null}
      onClose={() => props.onClose()}
    >
      <Menu.Item onSelect={(event) => props.onRefer("cells", event)}>
        {t(props.isRange ? "dataGrid.referCells" : "dataGrid.refer")}
      </Menu.Item>
      <Menu.Item onSelect={(event) => props.onRefer("rows", event)}>
        {t(props.isManyRows ? "dataGrid.referRows" : "dataGrid.referRow")}
      </Menu.Item>
    </AnchoredMenu>
  );
}
