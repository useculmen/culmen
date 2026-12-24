"use client";

import { messageVersionsMessages } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { chevronLeftIcon, chevronRightIcon } from "@culmen/icons";
import { useState } from "react";
import { classes } from "../classes.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { useSpeaker } from "../speak.ts";
import type { MessageVersionsProps } from "./types.ts";

export function MessageVersions({
  value,
  defaultValue = 1,
  total,
  onValueChange,
  previousLabel,
  nextLabel,
  status,
  className,
  ...rest
}: MessageVersionsProps) {
  const { t } = useMessages(messageVersionsMessages);
  const speaker = useSpeaker<HTMLSpanElement>(() => ({ level: "quiet" }));
  const [own, setOwn] = useState(defaultValue);
  const current = value ?? own;
  const move = (step: 1 | -1, event: Event) => {
    const next = current + step;
    if (next < 1 || next > total) return;
    const details = changeFrom(step === 1 ? "next-press" : "previous-press", event);
    onValueChange?.(next, details);
    if (value === undefined && !details.canceled) setOwn(next);
  };
  return (
    <div
      aria-label={t("messageVersions.label")}
      {...rest}
      className={classes("culmen-message-versions", className)}
      role="group"
    >
      <IconButton
        className="culmen-message-versions__previous"
        icon={chevronLeftIcon}
        size="sm"
        aria-label={previousLabel ?? t("messageVersions.previous")}
        aria-disabled={current <= 1 ? "true" : undefined}
        onClick={(event) => move(-1, event.nativeEvent)}
      />
      <span className="culmen-message-versions__count" aria-hidden="true">
        {current} / {total}
      </span>
      <span className="culmen-message-versions__status" role="status" ref={speaker}>
        {status ?? t("messageVersions.status", { current, total })}
      </span>
      <IconButton
        className="culmen-message-versions__next"
        icon={chevronRightIcon}
        size="sm"
        aria-label={nextLabel ?? t("messageVersions.next")}
        aria-disabled={current >= total ? "true" : undefined}
        onClick={(event) => move(1, event.nativeEvent)}
      />
    </div>
  );
}
