"use client";

import type { ChangeDetails } from "@culmen/core";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { ChoiceGroup, choiceItems, type ChoiceItems } from "../choice-group.tsx";
import { useFormReset } from "../form-reset.ts";
import { mergeRefs } from "../refs.ts";
import type { CheckboxGroupProps } from "./types.ts";

const canSend = (items: ChoiceItems, values: readonly string[] = []) =>
  choiceItems(items).some((item) => !item.disabled && values.includes(item.value));

const boxesIn = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLInputElement>(".culmen-checkbox__input"),
];

const checkedValues = (root: HTMLElement) =>
  boxesIn(root)
    .filter((box) => box.checked)
    .map((box) => box.value);

export function CheckboxGroup({
  orientation = "vertical",
  card = false,
  required = false,
  disabled = false,
  invalid = false,
  items,
  name,
  value,
  defaultValue,
  onValueChange,
  ref,
  ...rest
}: CheckboxGroupProps) {
  const root = useRef<HTMLFieldSetElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const [picked, setPicked] = useState(() => canSend(items, defaultValue));
  const follow = () => setPicked(canSend(items, checkedValues(root.current!)));
  useLayoutEffect(follow, [items, value, defaultValue]);
  useFormReset(root, follow);
  const isEmpty = value ? !canSend(items, value) : !picked;
  const change = (option: string, isOn: boolean, details: ChangeDetails) => {
    const others = (value ?? checkedValues(root.current!)).filter((other) => other !== option);
    const next = isOn ? [...others, option] : others;
    onValueChange?.(next, details);
    if (!details.canceled) setPicked(canSend(items, next));
  };
  return (
    <ChoiceGroup
      {...rest}
      ref={attach}
      block="culmen-checkbox-group"
      orientation={orientation}
      card={card}
      required={required}
      disabled={disabled}
      invalid={invalid}
    >
      {choiceItems(items).map((entry) => (
        <Checkbox
          key={entry.value}
          card={card}
          description={entry.description}
          name={name}
          value={entry.value}
          required={required && isEmpty}
          disabled={disabled || (entry.disabled ?? false)}
          invalid={invalid}
          {...(value
            ? { checked: value.includes(entry.value) }
            : { defaultChecked: defaultValue?.includes(entry.value) ?? false })}
          onCheckedChange={(isOn, details) => change(entry.value, isOn, details)}
        >
          {entry.label}
        </Checkbox>
      ))}
    </ChoiceGroup>
  );
}
