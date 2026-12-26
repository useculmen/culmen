"use client";

import type { CSSProperties, ReactNode } from "react";
import { classes } from "../classes.ts";
import { Item, Root } from "../description-list/description-list.tsx";
import { Cell, Row } from "../table/table.tsx";

interface FoldedRowProps {
  className?: string;
  width: number;
  level?: number | undefined;
  selected?: boolean;
  fields: readonly {
    key: string;
    header: string;
    nowrap?: boolean | undefined;
    content: ReactNode;
  }[];
}

export function FoldedRow({ className, width, level, selected = false, fields }: FoldedRowProps) {
  return (
    <Row className={classes("culmen-data-table__folded", className)} selected={selected}>
      <Cell colSpan={width}>
        <Root
          className="culmen-data-table__fields"
          style={
            level === undefined ? undefined : ({ "--data-table-level": level } as CSSProperties)
          }
        >
          {fields.map(({ key, header, nowrap, content }) => (
            <Item key={key} term={header} data-nowrap={nowrap ? "" : undefined}>
              {content}
            </Item>
          ))}
        </Root>
      </Cell>
    </Row>
  );
}
