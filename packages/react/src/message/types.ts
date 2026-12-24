import type { MessageTime, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/message";
import type { ComponentPropsWithRef, ReactNode } from "react";

type MessageSpecProps = SpecProps<typeof spec>;

export type MessageFrom = NonNullable<MessageSpecProps["from"]>;

export interface MessageProps
  extends MessageSpecProps, Omit<ComponentPropsWithRef<"article">, keyof MessageSpecProps> {
  author: string;
  avatar?: ReactNode;
  time?: MessageTime | undefined;
  edited?: boolean | undefined;
  replies?: number | undefined;
  onOpenReplies?: (() => void) | undefined;
  status?: "sending" | "failed" | undefined;
  error?: string | undefined;
  onRetry?: (() => void) | undefined;
}
