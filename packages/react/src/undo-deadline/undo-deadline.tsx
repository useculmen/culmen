"use client";

import { canUndo, speakUndo, undoDeadlineMessages, undoText, undoTime } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { useEffect, useId, useMemo, useReducer, useRef } from "react";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import type { UndoDeadlineProps } from "./types.ts";
import { useUndoMoment } from "./use-undo-moment.ts";

export function UndoDeadline({
  status = "idle",
  until,
  detail,
  label,
  now = Date.now,
  onUndo,
  onExtend,
  className,
  ref,
  ...rest
}: UndoDeadlineProps) {
  const { t, locale } = useMessages(undoDeadlineMessages);
  const lineId = useId();
  const root = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLParagraphElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const moment = useUndoMoment(status, until, now);
  const [, redraw] = useReducer((count: number) => count + 1, 0);
  const isOpen = canUndo(moment);
  useEffect(() => speakUndo(root.current!, line.current!), []);

  const isPressable = () => {
    redraw();
    return canUndo({ status, until, now: now() });
  };

  return (
    <div
      {...rest}
      ref={attach}
      className={classes("culmen-undo-deadline", className)}
      role="group"
      data-status={status}
      data-time={undoTime(moment)}
    >
      <Button
        className="culmen-undo-deadline__undo"
        variant="outline"
        size="sm"
        aria-describedby={lineId}
        aria-disabled={isOpen ? undefined : true}
        onClick={(event) => {
          if (isPressable()) onUndo?.(changeFrom("undo-press", event.nativeEvent));
        }}
      >
        {label ?? t("undoDeadline.undo")}
      </Button>
      {onExtend && (
        <Button
          className="culmen-undo-deadline__extend"
          variant="ghost"
          size="sm"
          aria-disabled={isOpen && until !== undefined ? undefined : true}
          onClick={(event) => {
            if (isPressable() && until !== undefined)
              onExtend(changeFrom("extend-press", event.nativeEvent));
          }}
        >
          {t("undoDeadline.extend")}
        </Button>
      )}
      <p className="culmen-undo-deadline__line" id={lineId} role="status" ref={line}>
        <span className="culmen-undo-deadline__time">{undoText(moment, t, locale)}</span>
        {detail && (
          <>
            {" · "}
            <span className="culmen-undo-deadline__detail">{detail}</span>
          </>
        )}
      </p>
    </div>
  );
}
