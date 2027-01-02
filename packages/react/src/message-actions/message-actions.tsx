"use client";

import { messageActionsMessages } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { dislikeIcon, likeIcon, refreshIcon } from "@culmen/icons";
import { useRef, useState, type MouseEvent } from "react";
import { classes } from "../classes.ts";
import { CopyControl } from "../copy-control.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { useSpeaker } from "../speak.ts";
import type { MessageActionsProps } from "./types.ts";

export function MessageActions({
  visibility = "hover",
  rating: given,
  defaultRating = null,
  copyText,
  onRetry,
  onRatingChange,
  actions = [],
  copyLabel,
  copiedLabel,
  retryLabel,
  likeLabel,
  dislikeLabel,
  className,
  ...rest
}: MessageActionsProps) {
  const { t } = useMessages(messageActionsMessages);
  const [ownRating, setOwnRating] = useState(defaultRating);
  const rating = given === undefined ? ownRating : given;
  const rate = (pressed: "like" | "dislike", event: MouseEvent) => {
    const next = rating === pressed ? null : pressed;
    const details = changeFrom("trigger-press", event.nativeEvent);
    onRatingChange?.(next, details);
    if (!details.canceled) setOwnRating(next);
  };
  const [status, setStatus] = useState("");
  const isRefused = useRef(false);
  const speaker = useSpeaker<HTMLSpanElement>(() => ({
    level: "quiet",
    priority: isRefused.current ? "now" : "next",
  }));
  const hasCopy = copyText !== undefined;
  if (!hasCopy && status) setStatus("");
  return (
    <div
      {...rest}
      className={classes("culmen-message-actions", className)}
      role="group"
      data-visibility={visibility}
    >
      {hasCopy && (
        <CopyControl
          className="culmen-message-actions__copy"
          value={copyText}
          label={copyLabel ?? t("messageActions.copy")}
          copiedLabel={copiedLabel ?? t("messageActions.copied")}
          size="sm"
          isStreamed
          onStatus={(text, refused) => {
            isRefused.current = refused;
            setStatus(text);
          }}
        />
      )}
      {onRetry && (
        <IconButton
          className="culmen-message-actions__retry"
          icon={refreshIcon}
          aria-label={retryLabel ?? t("messageActions.retry")}
          size="sm"
          onClick={() => onRetry()}
        />
      )}
      {onRatingChange && (
        <>
          <IconButton
            className="culmen-message-actions__like"
            icon={likeIcon}
            aria-label={likeLabel ?? t("messageActions.like")}
            size="sm"
            aria-pressed={rating === "like"}
            onClick={(event) => rate("like", event)}
          />
          <IconButton
            className="culmen-message-actions__dislike"
            icon={dislikeIcon}
            aria-label={dislikeLabel ?? t("messageActions.dislike")}
            size="sm"
            aria-pressed={rating === "dislike"}
            onClick={(event) => rate("dislike", event)}
          />
        </>
      )}
      {actions.map((action, index) => (
        <IconButton
          key={index}
          className="culmen-message-actions__action"
          icon={action.icon}
          aria-label={action.label}
          size="sm"
          onClick={() => action.onSelect()}
        />
      ))}
      <span className="culmen-message-actions__status" role="status" ref={speaker}>
        {status}
      </span>
    </div>
  );
}
