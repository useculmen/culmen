import { attributeChange, type ChangeDetails } from "@culmen/core";
import { changeFrom, createKept, createTextRestore, type TextControl } from "@culmen/core/controls";
import { createEffect, merge } from "solid-js";

export { attributed, changeFrom, createKept, createTextRestore } from "@culmen/core/controls";

type ChangeCallback = (value: never, details: never) => void;

export const attributeChanges = <P extends object>(
  props: P,
  ...names: { [K in keyof P]-?: K extends `on${string}Change` ? K : never }[keyof P][]
): P => {
  const wrapped = names.map((name) => [
    name,
    (value: never, details: never) =>
      (props[name] as ChangeCallback | undefined)?.(value, attributeChange(details)),
  ]);
  const attributing = merge(props, Object.fromEntries(wrapped));
  return attributing as P;
};

export const callHandler = (handler: unknown, event: Event) => {
  if (typeof handler === "function") handler(event);
  else if (Array.isArray(handler)) handler[0](handler[1], event);
};

export const hasCommandKey = (event: KeyboardEvent) =>
  /Mac|iPhone|iPad|iPod/.test(navigator.platform)
    ? event.metaKey && !event.ctrlKey
    : event.ctrlKey && !event.metaKey;

export const givenProp = <const Name extends "value" | "checked", V>(
  name: Name,
  value: V | undefined,
  initial: V | undefined,
): { [K in Name | `default${Capitalize<Name>}`]?: V } => {
  if (value !== undefined) return { [name]: value } as never;
  if (initial === undefined) return {};
  return { [name === "value" ? "defaultValue" : "defaultChecked"]: initial } as never;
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
    given: () => givenProp("value", props.value, props.defaultValue),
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

export const createResetEffect = (
  element: () => { readonly form: HTMLFormElement | null } | undefined,
  follow: () => void,
  redrawn: () => unknown = () => undefined,
) => {
  const followLater = (event: Event) =>
    setTimeout(() => {
      if (!event.defaultPrevented) follow();
    });
  createEffect(redrawn, () => {
    const form = element()?.form;
    form?.addEventListener("reset", followLater);
    return () => form?.removeEventListener("reset", followLater);
  });
};

export const createDefaultEffect = <T>(
  given: () => { value?: unknown; defaultValue?: unknown },
  kept: { get: () => T | undefined },
  show: (value: T) => void,
) =>
  createEffect(
    () => ({ isControlled: given().value !== undefined, initial: given().defaultValue }),
    ({ isControlled }) => {
      const value = kept.get();
      if (!isControlled && value !== undefined) show(value);
    },
  );

export function createSelectChange(
  given: () => { value?: string | undefined; defaultValue?: string | undefined },
  change: () => ((value: string, details: ChangeDetails) => void) | undefined,
  kept = createKept<string>(),
) {
  return (event: Event & { currentTarget: HTMLSelectElement }) => {
    const select = event.currentTarget;
    const next = select.value;
    const details = changeFrom("item-press", event);
    change()?.(next, details);
    if (details.canceled) {
      const first = [...select.options].find((option) => !option.disabled);
      const { value, defaultValue } = given();
      select.value = value ?? kept.get() ?? defaultValue ?? first?.value ?? "";
    } else kept.keep(next, select.form);
  };
}
