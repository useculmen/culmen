"use client";

import { checkpointMessages } from "@culmen/core";
import { useId } from "react";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import type { CheckpointProps } from "./types.ts";

export function Checkpoint({
  disabled = false,
  label,
  time,
  restoreLabel,
  onRestore,
  className,
  ...rest
}: CheckpointProps) {
  const { t } = useMessages(checkpointMessages);
  const labelId = useId();
  const restoreId = useId();
  return (
    <div
      {...rest}
      className={classes("culmen-checkpoint", className)}
      role="group"
      aria-labelledby={labelId}
    >
      <span className="culmen-checkpoint__label" id={labelId}>
        {label}
      </span>
      {time && <span className="culmen-checkpoint__time">{time}</span>}
      <Button
        className="culmen-checkpoint__restore"
        id={restoreId}
        variant="ghost"
        size="sm"
        disabled={disabled}
        aria-labelledby={`${restoreId} ${labelId}`}
        onClick={() => onRestore()}
      >
        {restoreLabel ?? t("checkpoint.restore")}
      </Button>
    </div>
  );
}
