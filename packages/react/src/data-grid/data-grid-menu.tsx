"use client";

import { dataGridMessages } from "@culmen/core";
import { useMessages } from "../locale/locale.tsx";
import { AnchoredMenu } from "../menu/anchored-menu.tsx";
import { Item } from "../menu/menu.tsx";

export interface DataGridMenuProps {
  anchor: HTMLElement;
  open: boolean;
  isRange: boolean;
  isManyRows: boolean;
  onRefer: (kind: "cells" | "rows", event: Event) => void;
  onClose: () => void;
}

export function DataGridMenu({
  anchor,
  open,
  isRange,
  isManyRows,
  onRefer,
  onClose,
}: DataGridMenuProps) {
  const { t } = useMessages(dataGridMessages);
  return (
    <AnchoredMenu anchor={anchor} focus={open ? "first" : null} onClose={onClose}>
      <Item onSelect={(event) => onRefer("cells", event)}>
        {t(isRange ? "dataGrid.referCells" : "dataGrid.refer")}
      </Item>
      <Item onSelect={(event) => onRefer("rows", event)}>
        {t(isManyRows ? "dataGrid.referRows" : "dataGrid.referRow")}
      </Item>
    </AnchoredMenu>
  );
}
