import { attributeChange, createChange, type ChangeDetails } from "@culmen/core";
import { sourceOf } from "@ui-sdk/core";

if (typeof document !== "undefined") sourceOf();

export const changeFrom = <const Reason extends string>(reason: Reason, event?: Event) =>
  createChange(reason, { source: sourceOf(event), event });

export const attributed =
  <V>(callback: ((value: V, details: ChangeDetails) => void) | undefined) =>
  (value: V, details: ChangeDetails) =>
    callback?.(value, attributeChange(details));

export const callHandler = (handler: unknown, event: Event) => {
  if (typeof handler === "function") handler(event);
  else if (Array.isArray(handler)) handler[0](handler[1], event);
};

type TextControl = HTMLInputElement | HTMLTextAreaElement;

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
  return {
    get: () => kept?.value,
    keep: (value: T, form: HTMLFormElement | null, read: () => T) => {
      if (!kept)
        form?.addEventListener("reset", () => setTimeout(() => (kept = { value: read() })));
      kept = { value };
    },
  };
}

interface TextChangeProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: ChangeDetails) => void;
  onBeforeInput?: unknown;
  onInput?: unknown;
}

type TextEvent = Event & { currentTarget: TextControl };

export const textChangeKeys = [
  "value",
  "defaultValue",
  "onValueChange",
  "onBeforeInput",
  "onInput",
] as const;

export function createTextChange(props: TextChangeProps) {
  const text = createTextRestore();
  let last: string | undefined;
  return {
    onBeforeInput: (event: TextEvent) => {
      text.remember(event.currentTarget);
      callHandler(props.onBeforeInput, event);
    },
    onInput: (event: TextEvent) => {
      const control = event.currentTarget;
      const details = changeFrom("input-change", event);
      props.onValueChange?.(control.value, details);
      if (details.canceled) text.restore(control, props.value ?? last ?? props.defaultValue ?? "");
      text.forget();
      last = control.value;
      callHandler(props.onInput, event);
    },
  };
}

export function createSelectChange(
  given: () => { value?: string | undefined; defaultValue?: string | undefined },
  change: () => ((value: string, details: ChangeDetails) => void) | undefined,
) {
  const kept = createKept<string>();
  return (event: Event & { currentTarget: HTMLSelectElement }) => {
    const select = event.currentTarget;
    const next = select.value;
    const details = changeFrom("item-press", event);
    change()?.(next, details);
    if (details.canceled) {
      const first = [...select.options].find((option) => !option.disabled);
      const { value, defaultValue } = given();
      select.value = value ?? kept.get() ?? defaultValue ?? first?.value ?? "";
    } else kept.keep(next, select.form, () => select.value);
  };
}
