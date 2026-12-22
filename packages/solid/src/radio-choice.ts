import type { ChangeDetails } from "@culmen/core";
import {
  changeFrom,
  createDefaultEffect,
  createKept,
  createResetEffect,
  givenProp,
} from "./change.ts";

interface RadioChoiceProps {
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string, details: ChangeDetails) => void;
}

export function createRadioChoice(props: RadioChoiceProps, root: () => HTMLFieldSetElement) {
  const kept = createKept<string>();
  const radios = () => [...root().querySelectorAll<HTMLInputElement>("input[type=radio]")];
  const checked = () => (props.value === undefined ? props.defaultValue : props.value);
  const show = (value: string | null | undefined) => {
    for (const radio of radios()) radio.checked = radio.value === value;
  };
  createDefaultEffect(() => props, kept, show);
  createResetEffect(root, () => show(checked()));
  return {
    given: (value: string) =>
      givenProp(
        "checked",
        props.value === undefined ? undefined : props.value === value,
        props.defaultValue === value,
      ),
    pick: (value: string, event: Event) => {
      const details = changeFrom("item-press", event);
      props.onValueChange?.(value, details);
      if (!details.canceled) kept.keep(value, root().form);
      if (details.canceled || props.value !== undefined)
        show(props.value === undefined ? (kept.get() ?? props.defaultValue) : props.value);
    },
  };
}
