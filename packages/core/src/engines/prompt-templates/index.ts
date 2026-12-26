import type { TokenInputController } from "@ui-sdk/core/token-input";
import { selectPlaces } from "../../prompt-place.ts";
import { promptBlanks, type PromptValue } from "../../prompt.ts";

export const selectBlank = (
  controller: TokenInputController,
  value: PromptValue,
  from: number,
): void => {
  const field = controller.editor.element;
  const blank = promptBlanks(value).find(({ start }) => start >= from);
  if (!field || !blank || document.activeElement !== field) return;
  selectPlaces(field, blank);
  const shown = getSelection()!.getRangeAt(0).getBoundingClientRect();
  const box = field.getBoundingClientRect();
  if (shown.top < box.top || shown.bottom > box.bottom)
    field.scrollTop += shown.top - box.top - field.clientHeight / 3;
};

export interface BlankCount {
  follow: (value: PromptValue) => void;
}

export const countBlanks = (
  start: PromptValue,
  isUndone: (value: PromptValue) => boolean,
  tell: (left: number | undefined) => void,
): BlankCount => {
  let left: number | undefined;
  let isDone = false;
  const follow = (value: PromptValue) => {
    if (isDone) return;
    const now = promptBlanks(value).length;
    isDone = now === 0;
    if (now === left) return;
    left = now;
    tell(isDone && isUndone(value) ? undefined : now);
  };
  follow(start);
  return { follow };
};
