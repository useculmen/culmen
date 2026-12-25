import { tabbable } from "./tabbable.ts";

const seenReasons = new Set([
  "trigger-press",
  "close-press",
  "action-press",
  "escape-key",
  "outside-press",
  "focus-out",
]);

export const marksSeen = (reason: string) => seenReasons.has(reason);

export const focusAfterCoachmark = (root: HTMLElement, target: HTMLElement) => {
  const control = tabbable(target)[0];
  if (control) return control;
  root.tabIndex = -1;
  return root;
};
