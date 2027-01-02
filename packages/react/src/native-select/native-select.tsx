"use client";

import { changeFrom } from "@culmen/core/controls";
import { useLayoutEffect, useMemo, useRef } from "react";
import { choiceItems } from "../choice-group.tsx";
import { Field } from "../field/field.tsx";
import { useFormReset } from "../form-reset.ts";
import { mergeRefs } from "../refs.ts";
import type { NativeSelectProps } from "./types.ts";

export function NativeSelect({
  size = "md",
  required = false,
  disabled = false,
  invalid = false,
  label,
  description,
  error,
  className,
  items,
  placeholder,
  value,
  defaultValue,
  onValueChange,
  onChange,
  ref,
  ...rest
}: NativeSelectProps) {
  const entries = choiceItems(items);
  const choices = [placeholder ?? [], entries.map((item) => item.label)].flat().join("\n");
  const select = useRef<HTMLSelectElement>(null);
  const attach = useMemo(() => mergeRefs(select, ref), [ref]);
  const last = useRef<string>(undefined);
  const show = (...wanted: (string | undefined)[]) => {
    const options = [...select.current!.options];
    const option =
      wanted
        .map((choice) => options.find((offered) => offered.value === choice))
        .find((offered) => offered !== undefined) ?? options.find((offered) => !offered.disabled);
    if (option) option.selected = true;
  };
  const follow = () => {
    last.current = select.current!.value;
  };
  useLayoutEffect(follow, [items, value, defaultValue, placeholder]);
  useFormReset(select, () => {
    show(value, defaultValue);
    follow();
  });
  return (
    <Field
      className={className}
      control={rest}
      label={label}
      description={description}
      error={error}
      required={required}
      disabled={disabled}
      invalid={invalid}
    >
      {(control) => (
        <div className="culmen-native-select" data-size={size} data-choices={choices}>
          <select
            {...rest}
            {...control}
            aria-invalid={control["aria-invalid"] ?? "false"}
            ref={attach}
            className="culmen-native-select__input"
            {...(value === undefined ? { defaultValue } : { value })}
            onChange={(event) => {
              const next = event.currentTarget.value;
              const details = changeFrom("item-press", event.nativeEvent);
              onValueChange?.(next, details);
              if (details.canceled) show(value, last.current);
              else last.current = next;
              onChange?.(event);
            }}
          >
            {placeholder !== undefined && (
              <option className="culmen-native-select__placeholder" value="" hidden>
                {placeholder}
              </option>
            )}
            {entries.map((entry) => (
              <option key={entry.value} value={entry.value} disabled={entry.disabled}>
                {entry.label}
              </option>
            ))}
          </select>
        </div>
      )}
    </Field>
  );
}
