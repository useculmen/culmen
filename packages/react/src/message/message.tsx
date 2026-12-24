"use client";

import { messageMessages, readTime } from "@culmen/core";
import { classes } from "../classes.ts";
import { useHydrated } from "../hydrated.ts";
import { useMessages } from "../locale/locale.tsx";
import { present } from "../present.ts";
import type { MessageProps } from "./types.ts";

function Time({ value, locale }: { value: Date; locale: string | undefined }) {
  const isHydrated = useHydrated();
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, options).format(value);
  return (
    <time
      key={String(isHydrated)}
      className="culmen-message__time"
      dateTime={value.toISOString()}
      title={format({ dateStyle: "full", timeStyle: "short" })}
      suppressHydrationWarning
    >
      {format({ timeStyle: "short" })}
    </time>
  );
}

const passFocusToMessage = (button: HTMLButtonElement) => () => {
  if (button.ownerDocument.activeElement !== button) return;
  const message = button.closest<HTMLElement>(".culmen-message")!;
  if (!message.hasAttribute("tabindex")) message.tabIndex = -1;
  message.focus();
};

export function Message({
  from = "assistant",
  streaming = false,
  continued = false,
  author,
  avatar,
  time,
  edited,
  replies,
  onOpenReplies,
  status,
  error,
  onRetry,
  className,
  children,
  ...rest
}: MessageProps) {
  const { t, locale } = useMessages(messageMessages);
  const sentAt = readTime(time);
  return (
    <article
      {...rest}
      className={classes("culmen-message", className)}
      data-from={from}
      data-continued={continued ? "" : undefined}
      data-streaming={streaming ? "" : undefined}
      aria-busy={streaming ? "true" : undefined}
    >
      {present(avatar) && (
        <span className="culmen-message__avatar" aria-hidden="true">
          {avatar}
        </span>
      )}
      <span className="culmen-message__author">{author}</span>
      {sentAt && <Time value={sentAt} locale={locale} />}
      {edited && <span className="culmen-message__edited">{t("message.edited")}</span>}
      <div className="culmen-message__content">{children}</div>
      {replies ? (
        onOpenReplies ? (
          <button className="culmen-message__replies" type="button" onClick={() => onOpenReplies()}>
            {t("message.replies", { count: replies })}
          </button>
        ) : (
          <span className="culmen-message__replies">
            {t("message.replies", { count: replies })}
          </span>
        )
      ) : null}
      {status && (
        <div className="culmen-message__status" data-status={status}>
          {status === "sending" ? t("message.sending") : (error ?? t("message.failed"))}
          {status === "failed" && onRetry && (
            <button
              ref={passFocusToMessage}
              className="culmen-message__retry"
              type="button"
              onClick={() => onRetry()}
            >
              {t("message.retry")}
            </button>
          )}
        </div>
      )}
    </article>
  );
}
