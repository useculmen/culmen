"use client";

import { announce, fieldListMessages } from "@culmen/core";
import { isFocusLost, rowResult, rowStep, rowTarget, type RowRequest } from "@culmen/core/controls";
import { addIcon, moreHorizontalIcon } from "@culmen/icons";
import { memo, useId, useLayoutEffect, useMemo, useRef } from "react";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useLazyMenu } from "../lazy-menu.ts";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldEnter } from "../menu/held-enter.ts";
import type { MenuAction } from "../menu/types.ts";
import { present } from "../present.ts";
import { mergeRefs } from "../refs.ts";
import { useKeptCallback } from "../use-kept.ts";
import type { FieldListProps } from "./types.ts";

const loadList = () => import("../menu/action-list.tsx");

interface RowMenuProps {
  label: string;
  items: readonly MenuAction[];
}

function RowMenu({ label, items }: RowMenuProps) {
  const button = useRef<HTMLButtonElement>(null);
  const { open, loaded, close, trigger } = useLazyMenu(button, loadList);
  return (
    <>
      <IconButton
        {...trigger}
        ref={button}
        className="culmen-field-list__menu"
        icon={moreHorizontalIcon}
        size="sm"
        tooltip={false}
        aria-label={label}
        aria-haspopup="menu"
        aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
        onKeyDown={(event) => {
          if (!event.altKey) trigger.onKeyDown(event);
        }}
      />
      {loaded && (
        <loaded.ActionList
          anchor={loaded.anchor}
          label={label}
          items={items}
          focus={open}
          onClose={close}
          align="end"
        />
      )}
    </>
  );
}

interface RowProps {
  id: string;
  index: number;
  label: string;
  isLast: boolean;
  isRemovable: boolean;
  onRemove: (id: string, at: number, from: Element) => void;
  onMove: (id: string, at: number, by: -1 | 1, from: Element) => void;
  children: FieldListProps["children"];
}

const Row = memo(function Row({
  id,
  index,
  label,
  isLast,
  isRemovable,
  onRemove,
  onMove,
  children,
}: RowProps) {
  const { t } = useMessages(fieldListMessages);
  const nameId = useId();
  const isOnly = index === 0 && isLast;
  return (
    <div
      className="culmen-field-list__row"
      role="group"
      aria-labelledby={nameId}
      onKeyDown={(event) => {
        if (event.target instanceof HTMLInputElement) ignoreHeldEnter(event);
        const by = rowStep(event.nativeEvent);
        if (!by) return;
        event.preventDefault();
        onMove(id, index, by, event.target as Element);
      }}
    >
      <div className="culmen-field-list__header">
        <span className="culmen-field-list__name" id={nameId}>
          {label}
        </span>
        {(!isOnly || isRemovable) && (
          <RowMenu
            label={t("fieldList.actions", { row: label })}
            items={[
              {
                id: "up",
                label: t("fieldList.moveUp"),
                disabled: index === 0,
                onSelect: (_, button) => onMove(id, index, -1, button),
              },
              {
                id: "down",
                label: t("fieldList.moveDown"),
                disabled: isLast,
                onSelect: (_, button) => onMove(id, index, 1, button),
              },
              {
                id: "remove",
                label: t("fieldList.remove"),
                disabled: !isRemovable,
                onSelect: (_, button) => onRemove(id, index, button),
              },
            ]}
          />
        )}
      </div>
      <div className="culmen-field-list__fields">{children(id, index)}</div>
    </div>
  );
});

export function FieldList({
  disabled = false,
  label,
  description,
  error,
  rows,
  rowLabel,
  addLabel,
  min = 0,
  max = Infinity,
  onAdd,
  onRemove,
  onMove,
  children,
  className,
  ref,
  "aria-describedby": outside,
  ...rest
}: FieldListProps) {
  const { t } = useMessages(fieldListMessages);
  const id = useId();
  const root = useRef<HTMLFieldSetElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const request = useRef<RowRequest>(undefined);
  const descriptionId = present(description) ? `${id}-description` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  const ask = (next: Omit<RowRequest, "before">) => {
    request.current = { ...next, before: [...rows] };
  };
  const remove = useKeptCallback((row: string, at: number, from: Element) => {
    ask({ does: "remove", id: row, label: rowLabel(at), from });
    onRemove(row);
  });
  const move = useKeptCallback((row: string, at: number, by: -1 | 1, from: Element) => {
    const to = at + by;
    if (to < 0 || to >= rows.length) return;
    ask({ does: "move", id: row, label: rowLabel(at), from });
    onMove(row, to);
  });

  useLayoutEffect(() => {
    const asked = request.current;
    const result = asked && rowResult(asked, rows);
    if (!result) return;
    request.current = undefined;
    const { does, at } = result;
    const row = result.label ?? rowLabel(at);
    announce(
      does === "add"
        ? t("fieldList.added", { row })
        : does === "remove"
          ? t("fieldList.removed", { row })
          : t("fieldList.moved", { row, place: at + 1, count: rows.length }),
      { level: "quiet", topic: root.current, from: root.current! },
    );
    if (!isFocusLost() && (does === "move" || document.activeElement !== asked.from)) return;
    const target = does === "move" ? asked.from : rowTarget(root.current!, result);
    if (target instanceof HTMLElement) target.focus();
  });

  return (
    <fieldset
      {...rest}
      ref={attach}
      className={classes("culmen-field-list", className)}
      aria-labelledby={`${id}-label`}
      aria-describedby={classes(descriptionId, errorId, outside) || undefined}
      disabled={disabled}
      data-disabled={disabled ? "" : undefined}
    >
      <legend className="culmen-field-list__label" id={`${id}-label`}>
        {label}
      </legend>
      {descriptionId && (
        <p className="culmen-field-list__description" id={descriptionId}>
          {description}
        </p>
      )}
      <div className="culmen-field-list__rows">
        {rows.map((row, index) => (
          <Row
            key={row}
            id={row}
            index={index}
            label={rowLabel(index)}
            isLast={index === rows.length - 1}
            isRemovable={rows.length > min}
            onRemove={remove}
            onMove={move}
          >
            {children}
          </Row>
        ))}
      </div>
      <Button
        className="culmen-field-list__add"
        variant="outline"
        size="sm"
        startIcon={addIcon}
        disabled={rows.length >= max}
        onKeyDown={ignoreHeldEnter}
        onClick={(event) => {
          ask({ does: "add", from: event.currentTarget });
          onAdd();
        }}
      >
        {addLabel}
      </Button>
      {errorId && (
        <p className="culmen-field-list__error" id={errorId}>
          {error}
        </p>
      )}
    </fieldset>
  );
}
