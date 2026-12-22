import type { ChangeDetails } from "@culmen/core";
import { changeFrom, createKept, createTextRestore, type TextControl } from "@culmen/core/controls";

export { attributed, changeFrom, createKept, createTextRestore } from "@culmen/core/controls";

export const callHandler = (handler: unknown, event: Event) => {
  if (typeof handler === "function") handler(event);
  else if (Array.isArray(handler)) handler[0](handler[1], event);
};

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
