"use client";

import { useId, useMemo, useRef } from "react";
import { ChoiceGroup, choiceItems } from "../choice-group.tsx";
import { useRadioChoice } from "../radio-choice.ts";
import { mergeRefs } from "../refs.ts";
import type { RadioGroupProps } from "./types.ts";

export function RadioGroup({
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
}: RadioGroupProps) {
  const id = useId();
  const root = useRef<HTMLFieldSetElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const choice = useRadioChoice({
    root,
    drawn: items,
    value,
    defaultValue,
    onValueChange: (next, details) => next !== null && onValueChange?.(next, details),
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
      card={card}
      required={required}
      disabled={disabled}
      invalid={invalid}
    >
      {choiceItems(items).map((item, index) => (
        <label
          key={item.value}
          className="culmen-radio-group__item"
          data-disabled={item.disabled ? "" : undefined}
        >
          <input
            className="culmen-radio-group__input"
            type="radio"
            name={name ?? id}
            value={item.value}
            required={required}
            aria-invalid="false"
            disabled={item.disabled}
            {...(item.description && {
              "aria-labelledby": `${id}-text-${index}`,
              "aria-describedby": `${id}-help-${index}`,
            })}
            {...choice.given(item.value)}
            onChange={(event) => choice.pick(item.value, event.nativeEvent)}
          />
          <span
            className="culmen-radio-group__text"
            id={item.description ? `${id}-text-${index}` : undefined}
          >
            {item.label}
          </span>
          {item.description && (
            <span className="culmen-radio-group__item-description" id={`${id}-help-${index}`}>
              {item.description}
            </span>
          )}
        </label>
      ))}
    </ChoiceGroup>
  );
}
