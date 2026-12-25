"use client";

import { reorderListMessages } from "@culmen/core";
import { sameValue, type MoveOrigin } from "@culmen/core/engines/reorder";
import type { reorderPrimitive } from "@culmen/core/engines/reorder-primitive";
import { dragHandleIcon } from "@culmen/icons";
import type { PrimitiveHandle } from "@ui-sdk/react/primitive";
import { memo, type ReactNode } from "react";
import { useMessages } from "../locale/locale.tsx";
import { ActionMenu } from "../menu/action-menu.tsx";
import type { MenuAction } from "../menu/types.ts";
import { Part } from "../part.tsx";
import type { ReorderListItem } from "./types.ts";

interface SharedProps<T extends ReorderListItem> {
  list: PrimitiveHandle<typeof reorderPrimitive>;
  hintId: string;
  readOnly: boolean;
  content: ((item: T) => ReactNode) | undefined;
}

interface RowProps<T extends ReorderListItem> extends SharedProps<T> {
  item: T;
  isFirst: boolean;
  isLast: boolean;
}

function RowContent<T extends ReorderListItem>({
  item,
  content,
}: Pick<RowProps<T>, "item" | "content">) {
  return <div className="culmen-reorder-list__content">{content ? content(item) : item.label}</div>;
}

const Content = memo(RowContent, sameValue) as typeof RowContent;

function RowParts<T extends ReorderListItem>({
  list,
  hintId,
  readOnly,
  content,
  item,
  isFirst,
  isLast,
}: RowProps<T>) {
  const { t } = useMessages(reorderListMessages);
  const { id, label } = item;
  const part = { value: id };
  const action = (
    name: "moveUp" | "moveDown" | "moveToTop" | "moveToBottom",
    disabled: boolean,
    move: (origin: MoveOrigin) => void,
  ): MenuAction => ({
    id: name,
    label: t(`reorderList.${name}`),
    disabled,
    onSelect: (event, button) => {
      button.focus();
      move({ reason: "item-press", event });
    },
  });
  const actions = [
    action("moveUp", isFirst, (origin) => list.api.step(id, -1, origin)),
    action("moveDown", isLast, (origin) => list.api.step(id, 1, origin)),
    action("moveToTop", isFirst, (origin) => list.api.move({ item: id, index: 0 }, origin)),
    action("moveToBottom", isLast, (origin) => list.api.move({ item: id }, origin)),
  ];
  return (
    <Part
      of={list}
      slot="item"
      keyed={part}
      as="li"
      className="culmen-reorder-list__item"
      data-item={id}
    >
      {!readOnly && (
        <Part
          of={list}
          slot="handle"
          keyed={part}
          as="button"
          render={
            <ActionMenu
              className="culmen-reorder-list__handle"
              icon={dragHandleIcon}
              align="start"
              aria-label={t("reorderList.handle", { item: label })}
              aria-describedby={hintId}
              items={actions}
            />
          }
        />
      )}
      <Content item={item} content={content} />
    </Part>
  );
}

const Row = memo(RowParts, sameValue) as typeof RowParts;

export interface RowsProps<T extends ReorderListItem> extends SharedProps<T> {
  items: readonly T[];
}

export function Rows<T extends ReorderListItem>({ items, ...shared }: RowsProps<T>) {
  return (
    <ul className="culmen-reorder-list__items" role="list">
      {items.map((item, index) => (
        <Row
          key={item.id}
          {...shared}
          item={item}
          isFirst={index === 0}
          isLast={index === items.length - 1}
        />
      ))}
    </ul>
  );
}
