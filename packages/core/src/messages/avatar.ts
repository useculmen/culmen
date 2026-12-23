import type { MessageGroup } from "../translate.ts";

export const avatarMessages = {
  "avatar.online": "{name}, online",
  "avatar.away": "{name}, away",
  "avatar.busy": "{name}, do not disturb",
  "avatar.offline": "{name}, offline",
} as const satisfies MessageGroup;
