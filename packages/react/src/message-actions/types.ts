import type { ChangeDetails, SpecProps } from "@culmen/core";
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
