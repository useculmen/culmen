import { createEffect, createSignal, For, merge, omit, Show, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import { messageActionsMessages, type ChangeDetails, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/message-actions";
import { dislikeIcon, likeIcon, refreshIcon, type IconSource } from "@culmen/icons";
import { changeFrom } from "../change.ts";
import { CopyControl } from "../copy-control.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createSpeaker } from "../speaker.ts";

type MessageActionsSpecProps = SpecProps<typeof spec>;

export type MessageRating = "like" | "dislike" | null;

export interface MessageAction {
  icon: IconSource;
  label: string;
  onSelect: () => void;
}

export interface MessageActionsProps
  extends
    MessageActionsSpecProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof MessageActionsSpecProps | "children"> {
  "aria-label": string;
  copyText?: string | undefined;
  onRetry?: (() => void) | undefined;
  rating?: MessageRating | undefined;
  defaultRating?: MessageRating | undefined;
  onRatingChange?: ((rating: MessageRating, details: ChangeDetails) => void) | undefined;
  actions?: readonly MessageAction[] | undefined;
  copyLabel?: string;
  copiedLabel?: string;
  retryLabel?: string;
  likeLabel?: string;
  dislikeLabel?: string;
}

export function MessageActions(props: MessageActionsProps) {
  const { t } = useMessages(messageActionsMessages);
  let isRefused = false;
  const speaker = createSpeaker(() => ({
    level: "quiet",
    priority: isRefused ? "now" : "next",
  }));
  const merged = merge({ visibility: "hover" } as const, props);
  const rest = omit(
    merged,
    "visibility",
    "actions",
    "rating",
    "defaultRating",
    "copyText",
    "onRetry",
    "onRatingChange",
    "copyLabel",
    "copiedLabel",
    "retryLabel",
    "likeLabel",
    "dislikeLabel",
    "class",
  );
  const [ownRating, setOwnRating] = createSignal<MessageRating>(
    untrack(() => props.defaultRating ?? null),
  );
  const rating = () => (merged.rating === undefined ? ownRating() : merged.rating);
  const rate = (pressed: "like" | "dislike", event: MouseEvent) => {
    const next = rating() === pressed ? null : pressed;
    const details = changeFrom("trigger-press", event);
    merged.onRatingChange?.(next, details);
    if (!details.canceled) setOwnRating(next);
  };
  const [status, setStatus] = createSignal("");
  createEffect(
    () => merged.copyText === undefined,
    (hasNoCopy) => {
      if (hasNoCopy) setStatus("");
    },
  );
  return (
    <div
      {...rest}
      class={["culmen-message-actions", merged.class]}
      role="group"
      data-visibility={merged.visibility}
    >
      <Show when={merged.copyText !== undefined}>
        <CopyControl
          class="culmen-message-actions__copy"
          value={merged.copyText ?? ""}
          label={merged.copyLabel ?? t("messageActions.copy")}
          copiedLabel={merged.copiedLabel ?? t("messageActions.copied")}
          size="sm"
          isStreamed
          onStatus={(text, refused) => {
            isRefused = refused;
            setStatus(text);
          }}
        />
      </Show>
      <Show when={merged.onRetry}>
        <IconButton
          class="culmen-message-actions__retry"
          icon={refreshIcon}
          aria-label={merged.retryLabel ?? t("messageActions.retry")}
          size="sm"
          onClick={() => merged.onRetry?.()}
        />
      </Show>
      <Show when={merged.onRatingChange}>
        <IconButton
          class="culmen-message-actions__like"
          icon={likeIcon}
          aria-label={merged.likeLabel ?? t("messageActions.like")}
          size="sm"
          aria-pressed={rating() === "like" ? "true" : "false"}
          onClick={(event) => rate("like", event)}
        />
        <IconButton
          class="culmen-message-actions__dislike"
          icon={dislikeIcon}
          aria-label={merged.dislikeLabel ?? t("messageActions.dislike")}
          size="sm"
          aria-pressed={rating() === "dislike" ? "true" : "false"}
          onClick={(event) => rate("dislike", event)}
        />
      </Show>
      <For each={merged.actions} keyed={false}>
        {(action) => (
          <IconButton
            class="culmen-message-actions__action"
            icon={action().icon}
            aria-label={action().label}
            size="sm"
            onClick={() => action().onSelect()}
          />
        )}
      </For>
      <span class="culmen-message-actions__status" role="status" ref={speaker}>
        {status()}
      </span>
    </div>
  );
}
