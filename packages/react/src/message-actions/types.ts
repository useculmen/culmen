import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/message-actions";
import type { IconSource } from "@culmen/icons";
import type { ComponentPropsWithRef } from "react";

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
    Omit<ComponentPropsWithRef<"div">, keyof MessageActionsSpecProps | "children"> {
  "aria-label": string;
  copyText?: string | undefined;
  onRetry?: (() => void) | undefined;
  onFeedback?: ((rating: MessageRating) => void) | undefined;
  actions?: readonly MessageAction[] | undefined;
  copyLabel?: string;
  copiedLabel?: string;
  retryLabel?: string;
  likeLabel?: string;
  dislikeLabel?: string;
}
