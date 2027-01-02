import { isComposingKey } from "./composing.ts";
const keyedAnswers = 9;

export const answerKey = (index: number): string | undefined =>
  index < keyedAnswers ? String(index + 1) : undefined;

export const pickedByKey = (
  event: Pick<
    KeyboardEvent,
    | "key"
    | "altKey"
    | "ctrlKey"
    | "metaKey"
    | "repeat"
    | "isComposing"
    | "keyCode"
    | "defaultPrevented"
  >,
): number | undefined => {
  if (event.defaultPrevented || event.repeat) return;
  if (isComposingKey(event)) return;
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  return /^[1-9]$/.test(event.key) ? Number(event.key) - 1 : undefined;
};

export const takesText = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    target.matches("textarea, select, input:not([type=radio], [type=checkbox])"));
