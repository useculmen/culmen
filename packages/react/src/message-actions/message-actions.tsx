"use client";

import { messageActionsMessages } from "@culmen/core";
import { copiedIcon, copyIcon, dislikeIcon, likeIcon, refreshIcon } from "@culmen/icons";
import { useEffect, useRef, useState } from "react";
import { classes } from "../classes.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { MessageActionsProps } from "./types.ts";

export function MessageActions({
  visibility = "hover",
  liked = false,
  disliked = false,
  copyText,
  onRetry,
  onFeedback,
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
  const [status, setStatus] = useState("");
  const reset = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(reset.current), []);
  const copy = async () => {
    await navigator.clipboard.writeText(copyText ?? "");
    setStatus(copiedLabel ?? t("messageActions.copied"));
    clearTimeout(reset.current);
    reset.current = setTimeout(() => setStatus(""), 2000);
  };
  return (
    <div
      {...rest}
      className={classes("culmen-message-actions", className)}
      role="group"
      data-visibility={visibility}
    >
      {copyText !== undefined && (
        <IconButton
          className="culmen-message-actions__copy"
          icon={status ? copiedIcon : copyIcon}
          aria-label={copyLabel ?? t("messageActions.copy")}
          size="sm"
          onClick={copy}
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
      {onFeedback && (
        <>
          <IconButton
            className="culmen-message-actions__like"
            icon={likeIcon}
            aria-label={likeLabel ?? t("messageActions.like")}
            size="sm"
            aria-pressed={liked}
            onClick={() => onFeedback(liked ? null : "like")}
          />
          <IconButton
            className="culmen-message-actions__dislike"
            icon={dislikeIcon}
            aria-label={dislikeLabel ?? t("messageActions.dislike")}
            size="sm"
            aria-pressed={disliked}
            onClick={() => onFeedback(disliked ? null : "dislike")}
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
      <span className="culmen-message-actions__status" role="status">
        {status}
      </span>
    </div>
  );
}
