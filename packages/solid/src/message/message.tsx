import { createEffect, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  dateFormat,
  messageMessages,
  readTime,
  type MessageTime,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/message";
import { useMessages } from "../locale/locale.tsx";

type MessageSpecProps = SpecProps<typeof spec>;

export type MessageFrom = NonNullable<MessageSpecProps["from"]>;

export interface MessageProps
  extends MessageSpecProps, Omit<JSX.HTMLAttributes<HTMLElement>, keyof MessageSpecProps> {
  author: string;
  avatar?: JSX.Element;
  time?: MessageTime | undefined;
  edited?: boolean | undefined;
  replies?: number | undefined;
  onOpenReplies?: (() => void) | undefined;
  status?: "sending" | "failed" | undefined;
  error?: string | undefined;
  onRetry?: (() => void) | undefined;
  children?: JSX.Element;
}

function Time(props: { value: Date; locale: string | undefined }) {
  const format = (options: Intl.DateTimeFormatOptions) =>
    dateFormat(props.locale, options).format(props.value);
  return (
    <time
      class="culmen-message__time"
      datetime={props.value.toISOString()}
      title={format({ dateStyle: "full", timeStyle: "short" })}
    >
      {format({ timeStyle: "short" })}
    </time>
  );
}

export function Message(props: MessageProps) {
  const { t, locale } = useMessages(messageMessages);
  const merged = merge({ from: "assistant", streaming: false, continued: false } as const, props);
  const rest = omit(
    merged,
    "from",
    "streaming",
    "continued",
    "author",
    "avatar",
    "time",
    "edited",
    "replies",
    "onOpenReplies",
    "status",
    "error",
    "onRetry",
    "class",
    "children",
  );
  let content: HTMLDivElement | undefined;
  createEffect(
    () => {
      void [merged.status, merged.onRetry];
      const message = content?.parentElement;
      const focused = message?.ownerDocument.activeElement;
      return focused && message.contains(focused) && focused.closest(".culmen-message__retry")
        ? focused
        : null;
    },
    (focused) => {
      const message = content?.parentElement;
      if (!focused || focused.isConnected || !message) return;
      if (!message.hasAttribute("tabindex")) message.tabIndex = -1;
      message.focus();
    },
  );
  return (
    <article
      {...rest}
      class={["culmen-message", merged.class]}
      data-from={merged.from}
      data-continued={merged.continued ? "" : undefined}
      data-streaming={merged.streaming ? "" : undefined}
      aria-busy={merged.streaming ? "true" : undefined}
    >
      <Show when={merged.avatar}>
        <span class="culmen-message__avatar" aria-hidden="true">
          {merged.avatar}
        </span>
      </Show>
      <span class="culmen-message__author">{merged.author}</span>
      <Show when={readTime(merged.time)}>
        {(time) => <Time value={time()} locale={locale()} />}
      </Show>
      <Show when={merged.edited}>
        <span class="culmen-message__edited">{t("message.edited")}</span>
      </Show>
      <div ref={content} class="culmen-message__content">
        {merged.children}
      </div>
      <Show when={merged.replies}>
        {(count) => (
          <Show
            when={merged.onOpenReplies}
            fallback={
              <span class="culmen-message__replies">
                {t("message.replies", { count: count() })}
              </span>
            }
          >
            <button
              class="culmen-message__replies"
              type="button"
              onClick={() => merged.onOpenReplies?.()}
            >
              {t("message.replies", { count: count() })}
            </button>
          </Show>
        )}
      </Show>
      <Show when={merged.status}>
        {(status) => (
          <div class="culmen-message__status" data-status={status()}>
            {status() === "sending" ? t("message.sending") : (merged.error ?? t("message.failed"))}
            <Show when={status() === "failed" && merged.onRetry}>
              <button
                class="culmen-message__retry"
                type="button"
                onClick={() => merged.onRetry?.()}
              >
                {t("message.retry")}
              </button>
            </Show>
          </div>
        )}
      </Show>
    </article>
  );
}
