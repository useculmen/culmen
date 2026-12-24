import { announceChanges } from "@culmen/core";

export const speakQuietly = (element: HTMLElement | null) =>
  element ? announceChanges(element, () => ({ level: "quiet" })) : undefined;
