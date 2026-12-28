import type { ChangeDetails, LoadStatus, SpecProps } from "@culmen/core";
import type { Operator } from "@culmen/core/engines/bridge";
import type {
  LinkPressDetails,
  NotificationAnswer,
  NotificationItem,
} from "@culmen/core/engines/notifications";
import type spec from "@culmen/core/specs/notification-center";
import type { ComponentPropsWithRef, ReactNode } from "react";
import type { HeadingLevel } from "../heading/types.ts";
import type { PopoverRootProps, PopoverTriggerProps } from "../popover/types.ts";

type NotificationCenterSpecProps = SpecProps<typeof spec>;

export interface NotificationSourceProps extends NotificationCenterSpecProps {
  items: readonly NotificationItem[];
  unread?: number | undefined;
  status?: LoadStatus | undefined;
  onRetry?: (() => void) | undefined;
  hasMore?: boolean | undefined;
  onLoadMore?: (() => void) | undefined;
  onOpen?: ((id: string, details: LinkPressDetails) => void) | undefined;
  onReadChange?:
    | ((
        id: string,
        isUnread: boolean,
        details: ChangeDetails<"link-press" | "toggle-press">,
      ) => NotificationAnswer)
    | undefined;
  onReadAll?:
    | ((newest: string, details: ChangeDetails<"read-all-press">) => NotificationAnswer)
    | undefined;
  onAction?:
    | ((id: string, action: string, details: ChangeDetails<"action-press">) => NotificationAnswer)
    | undefined;
  settingsHref?: string | undefined;
  label?: string | undefined;
  empty?: ReactNode;
  timeZone?: string | undefined;
  headingLevel?: HeadingLevel | undefined;
  operator?: Operator | undefined;
  actionNoun?: string | undefined;
}

export interface NotificationCenterProps
  extends
    NotificationSourceProps,
    Pick<PopoverRootProps, "open" | "defaultOpen" | "onOpenChange">,
    Omit<PopoverTriggerProps, keyof NotificationSourceProps | "children" | "render"> {}

export interface NotificationCenterListProps
  extends
    NotificationSourceProps,
    Omit<ComponentPropsWithRef<"div">, keyof NotificationSourceProps | "children"> {}
