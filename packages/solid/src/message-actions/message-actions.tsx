import { createSignal, merge, omit, onCleanup } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/message-actions";
import { Button } from "../button/button.tsx";
import { useLocale } from "../locale/locale.tsx";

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
  const { t } = useLocale();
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
      <Button class="culmen-message-actions__copy" variant="ghost" size="sm" onClick={copy}>
        {merged.copyLabel ?? t("messageActions.copy")}
      </Button>
      <Button
        class="culmen-message-actions__retry"
        variant="ghost"
        size="sm"
        onClick={() => merged.onRetry()}
      >
        {merged.retryLabel ?? t("messageActions.retry")}
      </Button>
      <Button
        class="culmen-message-actions__like"
        variant="ghost"
        size="sm"
        aria-pressed={merged.liked ? "true" : "false"}
        onClick={() => merged.onFeedback(merged.liked ? null : "like")}
      >
        {merged.likeLabel ?? t("messageActions.like")}
      </Button>
      <Button
        class="culmen-message-actions__dislike"
        variant="ghost"
        size="sm"
        aria-pressed={merged.disliked ? "true" : "false"}
        onClick={() => merged.onFeedback(merged.disliked ? null : "dislike")}
      >
        {merged.dislikeLabel ?? t("messageActions.dislike")}
      </Button>
      <span class="culmen-message-actions__status" role="status">
        {status()}
      </span>
    </div>
  );
}
