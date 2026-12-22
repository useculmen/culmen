import { sourceOf } from "@ui-sdk/core";
import { attributeChange, createChange, type ChangeDetails } from "./change.ts";

if (typeof document !== "undefined") sourceOf();

export const changeFrom = <const Reason extends string>(reason: Reason, event?: Event) =>
  createChange(reason, { source: sourceOf(event), event });

export const attributed =
  <V>(callback: ((value: V, details: ChangeDetails) => void) | undefined) =>
  (value: V, details: ChangeDetails) =>
    callback?.(value, attributeChange(details));

export type TextControl = HTMLInputElement | HTMLTextAreaElement;

export function createTextRestore() {
  let shown: { value: string; start: number | null; end: number | null } | undefined;
  return {
    remember: ({ value, selectionStart: start, selectionEnd: end }: TextControl) => {
      shown = { value, start, end };
    },
    forget: () => {
      shown = undefined;
    },
    restore: (control: TextControl, fallback: string) => {
      const { value, start, end } = shown ?? { value: fallback, start: null, end: null };
      control.value = value;
      if (start !== null) control.setSelectionRange(start, end);
    },
  };
}

export function createKept<T>() {
  let kept: { value: T } | undefined;
  let isListening = false;
  return {
    get: () => kept?.value,
    keep: (value: T, form: HTMLFormElement | null) => {
      if (!isListening)
        form?.addEventListener("reset", (event) =>
          setTimeout(() => {
            if (!event.defaultPrevented) kept = undefined;
          }),
        );
      isListening = true;
      kept = { value };
    },
  };
}
