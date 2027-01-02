"use client";

import {
  canUndo,
  speakUndo,
  undoDeadlineMessages,
  undoItem,
  undoSum,
  undoText,
  undoTime,
} from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { useEffect, useId, useMemo, useReducer, useRef } from "react";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import type { UndoDeadlineProps } from "./types.ts";
import { useKept } from "../use-kept.ts";
import { useUndoMoment } from "./use-undo-moment.ts";

export function UndoDeadline({
  items,
  status = "idle",
  until,
  description,
  label,
  now = Date.now,
  onUndo,
  onExtend,
  className,
  ref,
  ...rest
}: UndoDeadlineProps) {
  const { t, locale } = useMessages(undoDeadlineMessages);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLParagraphElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const all = useKept(items ?? undoItem(status, until));
  const moment = useUndoMoment(all, now);
  const [, redraw] = useReducer((count: number) => count + 1, 0);
  const isOpen = canUndo(moment);
  useEffect(() => speakUndo(root.current!, line.current!), []);

  const pressed = () => {
    redraw();
    return undoSum(all, now());
  };

  return (
    <div
      {...rest}
      ref={attach}
      className={classes("culmen-undo-deadline", className)}
      role="group"
      data-status={moment.status}
      data-time={undoTime(moment)}
      data-open={items && moment.ids.length}
    >
      <Button
        className="culmen-undo-deadline__undo"
        variant="outline"
        size="sm"
        aria-describedby={`${id}-deadline${description ? ` ${id}-description` : ""}`}
        aria-disabled={isOpen ? undefined : true}
        onClick={(event) => {
          const sum = pressed();
          if (canUndo(sum))
            onUndo?.(items ? sum.ids : [], changeFrom("undo-press", event.nativeEvent));
        }}
      >
        {label ?? t("undoDeadline.undo")}
      </Button>
      {onExtend && (
        <Button
          className="culmen-undo-deadline__extend"
          variant="ghost"
          size="sm"
          aria-disabled={isOpen && moment.until !== undefined ? undefined : true}
          onClick={(event) => {
            const sum = pressed();
            if (canUndo(sum) && sum.until !== undefined)
              onExtend(items ? sum.ids : [], changeFrom("extend-press", event.nativeEvent));
          }}
        >
          {t("undoDeadline.extend")}
        </Button>
      )}
      <p className="culmen-undo-deadline__line" role="status" ref={line}>
        <span className="culmen-undo-deadline__time">{undoText(moment, t, locale)}</span>
        {description && (
          <>
            {" · "}
            <span className="culmen-undo-deadline__description" id={`${id}-description`}>
              {description}
            </span>
          </>
        )}
      </p>
      <span className="culmen-undo-deadline__deadline" id={`${id}-deadline`} hidden>
        {undoText(moment, t, locale, true)}
      </span>
    </div>
  );
}
