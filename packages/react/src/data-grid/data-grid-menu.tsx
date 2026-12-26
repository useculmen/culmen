"use client";

import { columnsMessages, dataGridMessages } from "@culmen/core";
import type { ColumnAction } from "@culmen/core/engines/columns";
import type { ColumnMenu } from "@culmen/core/engines/grid";
import { useMessages } from "../locale/locale.tsx";
import { AnchoredMenu } from "../menu/anchored-menu.tsx";
import { Item } from "../menu/menu.tsx";

const messages = { ...dataGridMessages, ...columnsMessages };

export interface DataGridMenuProps {
  anchor: HTMLElement;
  open: boolean;
  isRange: boolean;
  isManyRows: boolean;
  column: ColumnMenu | null;
  finalFocus: () => HTMLElement | null;
  onRefer: (kind: "cells" | "rows", event: Event) => void;
  onColumnAction: (action: ColumnAction, event: Event) => void;
  onClose: () => void;
}

export function DataGridMenu({
  anchor,
  open,
  isRange,
  isManyRows,
  column,
  finalFocus,
  onRefer,
  onColumnAction,
  onClose,
}: DataGridMenuProps) {
  const { t } = useMessages(messages);
  if (column)
    return (
      <AnchoredMenu
        anchor={anchor}
        focus={open ? "first" : null}
        finalFocus={finalFocus}
        onClose={onClose}
      >
        {column.choices.map(({ id, label, disabled }) => (
          <Item key={id} disabled={disabled} onSelect={(event) => onColumnAction(id, event)}>
            {t(label)}
          </Item>
        ))}
      </AnchoredMenu>
    );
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
