import type { MediaPolicy, MessagePart, ToolCallPart } from "@culmen/core";
import type { ComponentPropsWithRef, ReactNode } from "react";
import type { MarkdownProps } from "../markdown/types.ts";

export type { ToolCallPart };

export type MarkdownOptions = Pick<
  MarkdownProps,
  "highlight" | "mention" | "citation" | "code" | "math" | "diagram"
>;

export interface MessagePartsProps
  extends MarkdownOptions, Omit<ComponentPropsWithRef<"div">, "children"> {
  parts: readonly MessagePart[];
  plain?: boolean | undefined;
  toolCall?: ((call: ToolCallPart) => ReactNode) | undefined;
  toolCallDuration?: ((calls: readonly ToolCallPart[]) => number | undefined) | undefined;
  media?: MediaPolicy | undefined;
  onOpenFile?: ((id: string) => void) | undefined;
}
