import { createEffect } from "solid-js";
import type { ChangeDetails } from "@culmen/core";
import { changeFrom, createKept, createResetEffect, givenProp } from "./change.ts";

interface RadioChoiceProps {
  readonly value?: string | null | undefined;
  readonly defaultValue?: string | null | undefined;
  onValueChange?(value: string, details: ChangeDetails): void;
}

export function createRadioChoice(props: RadioChoiceProps, root: () => HTMLFieldSetElement) {
  const kept = createKept<string>();
  const radios = () => [...root().querySelectorAll<HTMLInputElement>("input[type=radio]")];
  const chosen = () => kept.get() ?? props.defaultValue;
  const current = () => (props.value === undefined ? chosen() : props.value);
  const show = (value: string | null | undefined) => {
    for (const radio of radios()) radio.checked = radio.value === value;
  };
  const follow = () => {
    if (props.value !== undefined) show(props.value);
    else for (const radio of radios()) radio.defaultChecked = radio.value === props.defaultValue;
  };
  createEffect(
    () => ({ isControlled: props.value !== undefined, initial: props.defaultValue }),
    ({ isControlled, initial }) => {
      const picked = kept.get();
      if (isControlled) return;
      if (picked !== undefined) show(picked);
      else for (const radio of radios()) radio.defaultChecked = radio.value === initial;
    },
  );
  createResetEffect(root, follow);
  return {
    given: (value: string) =>
      givenProp(
        "checked",
        props.value === undefined ? undefined : props.value === value,
        chosen() === value,
      ),
    pick: (value: string, event: Event) => {
      const details = changeFrom("item-press", event);
      props.onValueChange?.(value, details);
      if (!details.canceled) kept.keep(value, root().form);
      show(current());
    },
  };
}
