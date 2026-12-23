import { merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { messageMessages, readTime, type MessageTime, type SpecProps } from "@culmen/core";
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
  children?: JSX.Element;
}

function Time(props: { value: Date; locale: string | undefined }) {
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(props.locale, options).format(props.value);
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
    "class",
    "children",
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
      <div class="culmen-message__content">{merged.children}</div>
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
    </article>
  );
}
