import type { ChangeDetails } from "../../change.ts";
import type { Actor } from "../runs/events.ts";

export interface NotificationAction {
  id: string;
  label: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  description?: string | undefined;
  time: string;
  isUnread?: boolean | undefined;
  href?: string | undefined;
  by?: (Actor & { src?: string | undefined }) | undefined;
  actions?: readonly NotificationAction[] | undefined;
}

export const mostActions = 2;

export const isUnread = (item: NotificationItem) => item.isUnread === true;

export type LinkPressDetails = ChangeDetails<"link-press"> & { event: MouseEvent };
