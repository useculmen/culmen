import type { ChangeDetails } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { useLayoutEffect, useRef, type RefObject } from "react";
import { useFormReset } from "./form-reset.ts";

export type RadioChoiceValue = string | null | undefined;

interface RadioChoiceProps {
  root: RefObject<HTMLFieldSetElement | null>;
  drawn: unknown;
  value: RadioChoiceValue;
  defaultValue: RadioChoiceValue;
  onValueChange: (value: string | null, details: ChangeDetails) => void;
  kept?: RadioChoiceValue;
  onKeptChange?: (kept: RadioChoiceValue) => void;
}

export function useRadioChoice({
  root,
  drawn,
  value,
  defaultValue,
  onValueChange,
  kept,
  onKeptChange,
}: RadioChoiceProps) {
  const last = useRef(kept);
  const isControlled = value !== undefined;
  const current = () => (isControlled ? value : last.current);
  const radios = () => [...root.current!.querySelectorAll<HTMLInputElement>("input[type=radio]")];
  const show = (next: RadioChoiceValue) => {
    for (const radio of radios()) radio.checked = radio.value === next;
  };
  const picked = () => radios().find((radio) => radio.checked)?.value;
  const follow = () => {
    last.current = picked();
  };
  const seen = useRef<readonly unknown[]>(undefined);
  useLayoutEffect(() => {
    const given = [drawn, value, defaultValue];
    if (seen.current?.every((one, index) => one === given[index])) return;
    seen.current = given;
    if (isControlled || last.current === undefined) follow();
    else show(last.current);
    if (!isControlled && last.current !== undefined && last.current !== defaultValue)
      onKeptChange?.(last.current);
  });
  useFormReset(root, () => {
    show(isControlled ? value : picked());
    follow();
    onKeptChange?.(undefined);
  });
  return {
    current,
    given: (item: string) =>
      isControlled ? { checked: item === value } : { defaultChecked: item === defaultValue },
    pick: (next: string | null, event: Event) => {
      const details = changeFrom(next === null ? "clear-press" : "item-press", event);
      onValueChange(next, details);
      if (!details.canceled) {
        last.current = next;
        if (!isControlled) onKeptChange?.(next);
      }
      if (details.canceled || !isControlled) show(current());
    },
  };
}
