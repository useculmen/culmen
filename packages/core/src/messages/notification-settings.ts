import type { MessageGroup } from "../translate.ts";

export const notificationSettingsMessages = {
  "notificationSettings.empty": "There is nothing to set yet.",
  "notificationSettings.notSaved": "This was not saved. Try again.",
} as const satisfies MessageGroup;
