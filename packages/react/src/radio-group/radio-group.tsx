"use client";

import { changeFrom } from "@culmen/core/controls";
import { useId, useLayoutEffect, useMemo, useRef } from "react";
import { ChoiceGroup, choiceItems } from "../choice-group.tsx";
import { useFormReset } from "../form-reset.ts";
import { mergeRefs } from "../refs.ts";
import type { RadioGroupProps } from "./types.ts";

export function RadioGroup({
  orientation = "vertical",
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
}: RadioGroupProps) {
  const ownName = useId();
  const root = useRef<HTMLFieldSetElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const last = useRef<string>(undefined);
  const radios = () => [
    ...root.current!.querySelectorAll<HTMLInputElement>(".culmen-radio-group__input"),
  ];
  const show = (next: string | null | undefined) => {
    for (const radio of radios()) radio.checked = radio.value === next;
  };
  const picked = () => radios().find((radio) => radio.checked)?.value;
  const follow = () => {
    last.current = picked();
  };
  const keep = () => {
    const isOffered = radios().some((radio) => radio.value === last.current);
    if (value === undefined && isOffered) show(last.current);
    follow();
  };
  useLayoutEffect(keep, [items, value, defaultValue]);
  useFormReset(root, () => {
    show(value === undefined ? picked() : value);
    follow();
  });
  return (
    <ChoiceGroup
      {...rest}
      ref={attach}
      block="culmen-radio-group"
      role="radiogroup"
      aria-orientation={orientation}
      aria-required={required ? "true" : undefined}
      aria-invalid={invalid ? "true" : undefined}
      orientation={orientation}
      required={required}
      disabled={disabled}
      invalid={invalid}
    >
      {choiceItems(items).map((item) => (
        <label
          key={item.value}
          className="culmen-radio-group__item"
          data-disabled={item.disabled ? "" : undefined}
        >
          <input
            className="culmen-radio-group__input"
            type="radio"
            name={name ?? ownName}
            value={item.value}
            required={required}
            disabled={item.disabled}
            {...(value === undefined
              ? { defaultChecked: item.value === defaultValue }
              : { checked: item.value === value })}
            onChange={(event) => {
              const details = changeFrom("item-press", event.nativeEvent);
              onValueChange?.(item.value, details);
              if (details.canceled) show(value === undefined ? last.current : value);
              else last.current = item.value;
            }}
          />
          <span className="culmen-radio-group__text">{item.label}</span>
        </label>
      ))}
    </ChoiceGroup>
  );
}
