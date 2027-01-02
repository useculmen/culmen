import { sourceOf } from "@ui-sdk/core";
import { announce, readableText } from "./announce.ts";
import { attributeChange, createChange, type ChangeDetails } from "./change.ts";
import { keepListKeys } from "./native-list.ts";
import { forgetRefusedPicks } from "./refused-pick.ts";
import { isWritingText } from "./typed-text.ts";

export { openForInvalid, watchInvalid } from "./closed-section.ts";
export { drawerFocus, drawerHeights, pressesDrawerGap } from "./drawer-panel.ts";
export { watchNarrow } from "./narrow.ts";
export { watchScrollBody } from "./scroll-body.ts";
export { canFormatTyped, createComposition, isWritingText, writeTyped } from "./typed-text.ts";
export { ignoreEarlierEnter } from "./earlier-enter.ts";
export { isComposingKey } from "./composing.ts";
export { createDateReset, watchDateProblem } from "./date-problem.ts";
export {
  createExportControl,
  type ExportControlView,
  type ExportNotice,
  type ExportSettings,
} from "./export-control.ts";
export { closeTab } from "./tab-close.ts";
export { watchClipboard } from "./focused-clipboard.ts";
export { isFindKey, watchLogSelection, type LogSelection } from "./log-selection.ts";
export { enterChatPanel, leaveChatPanel, watchChatPanel } from "./chat-panel.ts";
export * from "./date-time-field.ts";
export * from "./tree-select.ts";
export { createOrgChartView } from "./org-chart-view.ts";
export { rowResult, rowStep, rowTarget, type RowRequest } from "./field-list.ts";
export {
  enteredBefore,
  focusedName,
  holdWhileComposing,
  hasFocusIn,
  isPickingIn,
  keepPress,
  refusalIn,
  refusalsIn,
  sendsOnEnter,
  setRefusal,
  showText,
  submitForm,
  typedText,
} from "./form-inputs.ts";

if (typeof document !== "undefined") {
  sourceOf();
  forgetRefusedPicks();
  keepListKeys();
}

export const changeFrom = <const Reason extends string>(reason: Reason, event?: Event) =>
  createChange(reason, { source: sourceOf(event), event });

export const attributed =
  <V>(callback: ((value: V, details: ChangeDetails) => void) | undefined) =>
  (value: V, details: ChangeDetails) =>
    callback?.(value, attributeChange(details));

export const announceFieldError = (control: Element) => {
  const error = control.closest(".culmen-field")?.querySelector(":scope > .culmen-field__error");
  if (error) announce(readableText(error), { from: control });
};

export const isFocusLost = () => {
  const active = document.activeElement;
  return !active || active === document.body || !active.checkVisibility();
};

export type TextControl = HTMLInputElement | HTMLTextAreaElement;

export function createTextRestore() {
  let shown: { value: string; start: number | null; end: number | null } | undefined;
  return {
    last: () => shown?.value,
    remember: ({ value, selectionStart: start, selectionEnd: end }: TextControl) => {
      if (!isWritingText()) shown = { value, start, end };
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

export function watchHint(button: HTMLElement, show: (shown: boolean) => boolean | void) {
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
      shown = show(true) !== false;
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

export function onLeaveOrEscape(cancel: () => void) {
  const listeners = new AbortController();
  const { signal } = listeners;
  document.addEventListener("focusin", cancel, { signal });
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") cancel();
    },
    { signal },
  );
  return () => listeners.abort();
}

let pixel: CanvasRenderingContext2D | null | undefined;

const hexByte = (byte: number) => byte.toString(16).padStart(2, "0");

export function toHexColor(text: string, { alpha = false } = {}): string | undefined {
  const color = [text.trim(), `#${text.trim()}`].find(
    (candidate) =>
      CSS.supports("color", candidate) &&
      !/^(?:current|inherit|initial|unset|revert|light-dark|var)/i.test(candidate),
  );
  if (color === undefined) return undefined;
  pixel ??= Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext(
    "2d",
    { willReadFrequently: true },
  );
  if (!pixel) return undefined;
  pixel.clearRect(0, 0, 1, 1);
  pixel.fillStyle = "#000";
  pixel.fillStyle = color;
  const read = pixel.fillStyle;
  pixel.fillStyle = "#fff";
  pixel.fillStyle = color;
  if (pixel.fillStyle !== read) return undefined;
  pixel.fillRect(0, 0, 1, 1);
  const exact = /^rgba\((\d+), (\d+), (\d+), /.exec(String(pixel.fillStyle))?.slice(1).map(Number);
  const [red = 0, green = 0, blue = 0, opacity = 255] = pixel.getImageData(0, 0, 1, 1).data;
  if (!alpha && opacity === 0) return undefined;
  const solid = `#${(exact ?? [red, green, blue]).map(hexByte).join("")}`;
  return alpha && opacity < 255 ? `${solid}${hexByte(opacity)}` : solid;
}

const entry = 'input:not([type="hidden"]), select, textarea';
const focusable = `${entry}, button, [tabindex]`;

const controlIn = (part: Element | null | undefined) => {
  const controls = [...(part?.querySelectorAll<HTMLElement>(focusable) ?? [])].filter((control) =>
    control.checkVisibility({ visibilityProperty: true }),
  );
  return controls.find((control) => control.matches(entry)) ?? controls[0];
};

export function focusField(link: HTMLElement, field: string) {
  const target =
    document.getElementById(field) ??
    (link.closest("form") ?? document).querySelector<HTMLElement>(`[name="${CSS.escape(field)}"]`);
  const control =
    target?.matches(focusable) && target.checkVisibility()
      ? target
      : (controlIn(target) ?? controlIn(target?.parentElement));
  control?.focus();
  return control != null;
}

const pixels = (length: string) =>
  Number.parseFloat(length) *
  (length.trim().endsWith("rem")
    ? Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
    : 1);

export function valueOnTrack(
  track: HTMLElement,
  clientX: number,
  thumbSize: string,
  { min, max, step }: { min: number; max: number; step: number },
) {
  const { left, width } = track.getBoundingClientRect();
  const style = getComputedStyle(track);
  const inset = pixels(style.getPropertyValue(thumbSize)) / 2;
  const fraction = Math.min(Math.max((clientX - left - inset) / (width - inset * 2), 0), 1);
  const ratio = style.direction === "rtl" ? 1 - fraction : fraction;
  return Math.min(min + Math.round((ratio * (max - min)) / step) * step, max);
}

export const hasCommandKey = (event: KeyboardEvent) =>
  /Mac|iPhone|iPad|iPod/.test(navigator.platform)
    ? event.metaKey && !event.ctrlKey
    : event.ctrlKey && !event.metaKey;
