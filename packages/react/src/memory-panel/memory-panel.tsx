"use client";

import { memoryPanelMessages } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { deleteIcon, editIcon } from "@culmen/icons";
import { memo, useId, useRef, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useKeptCallback } from "../use-kept.ts";
import { useListFocus } from "../list-focus.ts";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldEnter } from "../menu/held-enter.ts";
import { Switch } from "../switch/switch.tsx";
import { Editor, type EditorProps } from "./editor.tsx";
import type { MemoryPanelProps } from "./types.ts";

interface RowProps {
  id: string;
  text: string;
  source: string | undefined;
  time: string | undefined;
  isEditable: boolean;
  isForgettable: boolean;
  onEdit: (id: string, text: string, event: Event) => ReturnType<EditorProps["onSave"]>;
  onForget: (id: string, event: MouseEvent) => void;
}

const Row = memo(function Row({
  id,
  text,
  source,
  time,
  isEditable,
  isForgettable,
  onEdit,
  onForget,
}: RowProps) {
  const { t } = useMessages(memoryPanelMessages);
  const [isEditing, setIsEditing] = useState(false);
  const edit = useRef<HTMLButtonElement>(null);
  if (isEditing)
    return (
      <li className="culmen-memory-panel__item">
        <Editor
          text={text}
          onClose={(returnsFocus) => {
            flushSync(() => setIsEditing(false));
            if (returnsFocus) edit.current?.focus();
          }}
          onSave={(written, event) => onEdit(id, written, event)}
        />
      </li>
    );
  return (
    <li className="culmen-memory-panel__item">
      <p className="culmen-memory-panel__text">{text}</p>
      {(source || time) && (
        <p className="culmen-memory-panel__meta">{[source, time].filter(Boolean).join(" · ")}</p>
      )}
      {(isEditable || isForgettable) && (
        <div className="culmen-memory-panel__controls">
          {isEditable && (
            <IconButton
              ref={edit}
              className="culmen-memory-panel__edit"
              icon={editIcon}
              size="sm"
              tooltip={t("memoryPanel.edit")}
              aria-label={t("memoryPanel.editItem", { text })}
              onClick={() => setIsEditing(true)}
              onKeyDown={ignoreHeldEnter}
            />
          )}
          {isForgettable && (
            <IconButton
              className="culmen-memory-panel__forget"
              onKeyDown={ignoreHeldEnter}
              icon={deleteIcon}
              size="sm"
              tooltip={t("memoryPanel.forget")}
              aria-label={t("memoryPanel.forgetItem", { text })}
              onClick={(event) => {
                if (event.detail <= 1) onForget(id, event);
              }}
            />
          )}
        </div>
      )}
    </li>
  );
});

export function MemoryPanel({
  items,
  title,
  remembering,
  defaultRemembering = true,
  onRememberingChange,
  onAdd,
  onEdit,
  onForget,
  className,
  ...rest
}: MemoryPanelProps) {
  const { t } = useMessages(memoryPanelMessages);
  const titleId = useId();
  const [isAdding, setIsAdding] = useState(false);
  const heading = useRef<HTMLParagraphElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const keepFocusAfter = useListFocus(items, {
    list,
    control: ".culmen-memory-panel__forget, textarea",
    fallback: heading,
  });
  const edit = useKeptCallback((id: string, text: string, event: Event) => {
    const details = changeFrom("edit-press", event);
    return { details, saving: onEdit?.(id, text, details) };
  });
  const forget = useKeptCallback((id: string, event: MouseEvent) => {
    const details = changeFrom("forget-press", event.nativeEvent);
    keepFocusAfter(id, details);
    onForget?.(id, details);
  });
  return (
    <section
      {...rest}
      className={classes("culmen-memory-panel", className)}
      aria-labelledby={titleId}
    >
      <div className="culmen-memory-panel__header">
        <p className="culmen-memory-panel__title" id={titleId} tabIndex={-1} ref={heading}>
          {title ?? t("memoryPanel.label")}
        </p>
        {onAdd && !isAdding && (
          <Button
            ref={addButton}
            className="culmen-memory-panel__add"
            variant="outline"
            size="sm"
            onClick={() => setIsAdding(true)}
            onKeyDown={ignoreHeldEnter}
          >
            {t("memoryPanel.add")}
          </Button>
        )}
      </div>
      {onRememberingChange && (
        <Switch
          className="culmen-memory-panel__remember"
          {...(remembering === undefined
            ? { defaultChecked: defaultRemembering }
            : { checked: remembering })}
          onCheckedChange={onRememberingChange}
        >
          {t("memoryPanel.remember")}
        </Switch>
      )}
      {isAdding && (
        <Editor
          text=""
          onClose={(returnsFocus) => {
            flushSync(() => setIsAdding(false));
            if (returnsFocus) addButton.current?.focus();
          }}
          onSave={(text, event) => {
            const details = changeFrom("add-press", event);
            return { details, saving: onAdd?.(text, details) };
          }}
        />
      )}
      {items.length > 0 ? (
        <ul className="culmen-memory-panel__list" role="list" ref={list}>
          {items.map(({ id, text, source, time }) => (
            <Row
              key={id}
              id={id}
              text={text}
              source={source}
              time={time}
              isEditable={!!onEdit}
              isForgettable={!!onForget}
              onEdit={edit}
              onForget={forget}
            />
          ))}
        </ul>
      ) : (
        <p className="culmen-memory-panel__empty">{t("memoryPanel.empty")}</p>
      )}
    </section>
  );
}
