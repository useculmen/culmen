import type { ChangeDetails, ChatWidgetOpenReason, ChatWidgetView, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/chat-widget";
import type { IconSource } from "@culmen/icons";
import type { ComponentPropsWithRef, MouseEvent, ReactNode } from "react";
import type { MenuAction } from "../menu/types.ts";

export type { ChatWidgetView } from "@culmen/core";

type ChatWidgetSpecProps = SpecProps<typeof spec>;

export type ChatWidgetAlign = NonNullable<ChatWidgetSpecProps["align"]>;

export interface ChatWidgetAction extends MenuAction {
  icon: IconSource;
}

export interface ChatWidgetProps
  extends
    ChatWidgetSpecProps,
    Omit<ComponentPropsWithRef<"div">, keyof ChatWidgetSpecProps | "title" | "popover"> {
  title: string;
  description?: ReactNode;
  media?: ReactNode;
  footer?: ReactNode;
  actions?: readonly ChatWidgetAction[] | undefined;
  onBack?: ((event: MouseEvent<HTMLButtonElement>) => void) | undefined;
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?:
    | ((open: boolean, details: ChangeDetails<ChatWidgetOpenReason>) => void)
    | undefined;
  view?: ChatWidgetView | undefined;
  defaultView?: ChatWidgetView | undefined;
  onViewChange?:
    | ((view: ChatWidgetView, details: ChangeDetails<"trigger-press">) => void)
    | undefined;
  expandable?: boolean | undefined;
  dockable?: boolean | undefined;
  unread?: number | undefined;
  greeting?: string | undefined;
  onGreetingDismiss?: (() => void) | undefined;
  launcherLabel?: string | undefined;
  launcherIcon?: IconSource | undefined;
}
