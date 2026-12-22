import { createSignal, merge, omit, onCleanup } from "solid-js";
import type { JSX } from "@solidjs/web";
import { messageActionsMessages, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/message-actions";
import { copiedIcon, copyIcon, dislikeIcon, likeIcon, refreshIcon } from "@culmen/icons";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";

type MessageActionsSpecProps = SpecProps<typeof spec>;

export type MessageRating = "like" | "dislike" | null;

export interface MessageActionsProps
  extends
    MessageActionsSpecProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof MessageActionsSpecProps | "children"> {
  "aria-label": string;
  copyText: string;
  onRetry: () => void;
  onFeedback: (rating: MessageRating) => void;
  copyLabel?: string;
  copiedLabel?: string;
  retryLabel?: string;
  likeLabel?: string;
  dislikeLabel?: string;
}

export function MessageActions(props: MessageActionsProps) {
  const { t } = useMessages(messageActionsMessages);
  const merged = merge(
    {
      liked: false,
      disliked: false,
    } as const,
    props,
  );
  const rest = omit(
    merged,
    "liked",
    "disliked",
    "copyText",
    "onRetry",
    "onFeedback",
    "copyLabel",
    "copiedLabel",
    "retryLabel",
    "likeLabel",
    "dislikeLabel",
    "class",
  );
  const [status, setStatus] = createSignal("");
  let reset: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(reset));
  const copy = async () => {
    await navigator.clipboard.writeText(merged.copyText);
    setStatus(merged.copiedLabel ?? t("messageActions.copied"));
    clearTimeout(reset);
    reset = setTimeout(() => setStatus(""), 2000);
  };
  return (
    <div {...rest} class={["culmen-message-actions", merged.class]} role="group">
      <IconButton
        class="culmen-message-actions__copy"
        icon={status() ? copiedIcon : copyIcon}
        aria-label={merged.copyLabel ?? t("messageActions.copy")}
        size="sm"
        onClick={copy}
      />
      <IconButton
        class="culmen-message-actions__retry"
        icon={refreshIcon}
        aria-label={merged.retryLabel ?? t("messageActions.retry")}
        size="sm"
        onClick={() => merged.onRetry()}
      />
      <IconButton
        class="culmen-message-actions__like"
        icon={likeIcon}
        aria-label={merged.likeLabel ?? t("messageActions.like")}
        size="sm"
        aria-pressed={merged.liked ? "true" : "false"}
        onClick={() => merged.onFeedback(merged.liked ? null : "like")}
      />
      <IconButton
        class="culmen-message-actions__dislike"
        icon={dislikeIcon}
        aria-label={merged.dislikeLabel ?? t("messageActions.dislike")}
        size="sm"
        aria-pressed={merged.disliked ? "true" : "false"}
        onClick={() => merged.onFeedback(merged.disliked ? null : "dislike")}
      />
      <span class="culmen-message-actions__status" role="status">
        {status()}
      </span>
    </div>
  );
}
