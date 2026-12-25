"use client";

import { useId, useMemo, useRef } from "react";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import { present } from "../present.ts";
import { useRadioChoice } from "../radio-choice.ts";
import { mergeRefs } from "../refs.ts";
import type { SegmentedControlItemData, SegmentedControlProps } from "./types.ts";

export function SegmentedControl({
  size = "md",
  labelHidden = false,
  required = false,
  disabled = false,
  invalid = false,
  label,
  description,
  error,
  items,
  name,
  value,
  defaultValue,
  onValueChange,
  className,
  ref,
  ...rest
}: SegmentedControlProps) {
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
  const descriptionId = present(description) ? `${id}-description` : undefined;
  const errorId = present(error) ? `${id}-error` : undefined;
  return (
    <fieldset
      {...rest}
      ref={attach}
      className={classes("culmen-segmented-control", className)}
      role="radiogroup"
      aria-labelledby={`${id}-label`}
      aria-describedby={classes(descriptionId, errorId, rest["aria-describedby"]) || undefined}
      aria-required={required ? "true" : undefined}
      aria-invalid={invalid ? "true" : undefined}
      disabled={disabled}
      data-size={size}
      data-label-hidden={labelHidden ? "" : undefined}
      data-required={required ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      data-invalid={invalid ? "" : undefined}
    >
      <legend className="culmen-segmented-control__label" id={`${id}-label`}>
        {label}
      </legend>
      {descriptionId && (
        <p className="culmen-segmented-control__description" id={descriptionId}>
          {description}
        </p>
      )}
      <div className="culmen-segmented-control__items">
        {items.map((entry) => {
          const item: SegmentedControlItemData =
            typeof entry === "string" ? { value: entry, label: entry } : entry;
          return (
            <label
              key={item.value}
              className="culmen-segmented-control__item"
              data-disabled={item.disabled ? "" : undefined}
            >
              <input
                className="culmen-segmented-control__input"
                type="radio"
                name={name ?? id}
                value={item.value}
                required={required}
                aria-invalid="false"
                disabled={item.disabled}
                {...choice.given(item.value)}
                onChange={(event) => choice.pick(item.value, event.nativeEvent)}
              />
              {item.icon && <Icon icon={item.icon} decorative />}
              <span className="culmen-segmented-control__text">{item.label}</span>
            </label>
          );
        })}
      </div>
      {errorId && (
        <p className="culmen-segmented-control__error" id={errorId}>
          {error}
        </p>
      )}
    </fieldset>
  );
}
