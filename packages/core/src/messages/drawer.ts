import type { MessageGroup } from "../translate.ts";

export const drawerMessages = {
  "drawer.resize": "Resize",
  "drawer.actions": "Actions",
  "drawer.more": "More actions",
  "drawer.expand": "Expand",
  "drawer.shrink": "Exit full screen",
  "drawer.close": "Close",
} as const satisfies MessageGroup;
