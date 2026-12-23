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

const hoverDelay = 500;
const groupWindow = 400;

let lastHiddenAt = Number.NEGATIVE_INFINITY;

export function watchHint(button: HTMLElement, show: (shown: boolean) => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let shown = false;
  const hide = () => {
    clearTimeout(timer);
    if (shown) lastHiddenAt = performance.now();
    shown = false;
    show(false);
  };
  const open = () => {
    if (button.isConnected && button.getAttribute("aria-expanded") !== "true") {
      shown = true;
      show(true);
    }
  };
  const listeners = new AbortController();
  const { signal } = listeners;
  button.addEventListener(
    "pointerenter",
    (event) => {
      if (event.pointerType === "touch") return;
      clearTimeout(timer);
      const follows = performance.now() - lastHiddenAt < groupWindow;
      timer = setTimeout(open, follows ? 0 : hoverDelay);
    },
    { signal },
  );
  for (const type of ["pointerleave", "pointerdown", "click", "blur"])
    button.addEventListener(type, hide, { signal });
  button.addEventListener(
    "focus",
    () => {
      if (button.matches(":focus-visible")) open();
    },
    { signal },
  );
  button.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") hide();
    },
    { signal },
  );
  if (button.matches(":focus-visible")) open();
  return () => {
    clearTimeout(timer);
    listeners.abort();
  };
}
