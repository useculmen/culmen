"use client";

import { boardMessages } from "@culmen/core";
import type { BoardColumn } from "@culmen/core/engines/board";
import { useMessages } from "../locale/locale.tsx";
import { AnchoredMenu, type AnchoredMenuProps } from "../menu/anchored-menu.tsx";
import { Item, Separator } from "../menu/menu.tsx";

export interface BoardMenuProps extends Pick<
  AnchoredMenuProps,
  "anchor" | "focus" | "onClose" | "finalFocus"
> {
  columns: readonly BoardColumn[];
  isFirst: boolean;
  isLast: boolean;
  onColumn: (column: string, event: Event) => void;
  onStep: (by: -1 | 1, event: Event) => void;
}

export function BoardMenu({ columns, isFirst, isLast, onColumn, onStep, ...rest }: BoardMenuProps) {
  const { t } = useMessages(boardMessages);
  const isAlone = isFirst && isLast;
  return (
    <AnchoredMenu {...rest} align="end">
      {columns.map(({ id, label }) => (
        <Item key={id} onSelect={(event) => onColumn(id, event)}>
          {t("board.moveTo", { column: label })}
        </Item>
      ))}
      {columns.length > 0 && !isAlone && <Separator />}
      {columns.length === 0 && isAlone && <Item disabled>{t("board.nowhere")}</Item>}
      {!isAlone && (
        <>
          <Item disabled={isFirst} onSelect={(event) => onStep(-1, event)}>
            {t("board.moveUp")}
          </Item>
          <Item disabled={isLast} onSelect={(event) => onStep(1, event)}>
            {t("board.moveDown")}
          </Item>
        </>
      )}
    </AnchoredMenu>
  );
}
