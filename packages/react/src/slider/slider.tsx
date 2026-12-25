"use client";

import { changeFrom } from "@culmen/core/controls";
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Field } from "../field/field.tsx";
import { useFormReset } from "../form-reset.ts";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import type { SliderProps } from "./types.ts";

export function Slider({
  disabled = false,
  invalid = false,
  label,
  description,
  error,
  className,
  min,
  max,
  step,
  format,
  locale,
  value,
  defaultValue,
  onValueChange,
  onInput,
  style,
  ref,
  ...rest
}: SliderProps) {
  const { locale: appLocale } = useMessages({});
  const lowest = min ?? 0;
  const highest = max ?? 100;
  const slider = useRef<HTMLInputElement>(null);
  const attach = useMemo(() => mergeRefs(slider, ref), [ref]);
  const [moved, setMoved] = useState(defaultValue ?? (lowest + highest) / 2);
  const current = value ?? moved;
  const latest = useRef(current);
  const accept = (next: number) => {
    latest.current = next;
    setMoved(next);
  };
  const follow = () => accept(slider.current!.valueAsNumber);
  useLayoutEffect(follow, [value, defaultValue, min, max, step]);
  useFormReset(slider, follow);
  const text = new Intl.NumberFormat(locale ?? appLocale, format).format(current);
  const percent = `${((current - lowest) / (highest - lowest || 1)) * 100}%`;
  return (
    <Field
      className={className}
      control={rest}
      label={label}
      description={description}
      error={error}
      disabled={disabled}
      invalid={invalid}
    >
      {({ required: _required, ...control }) => (
        <div className="culmen-slider">
          <input
            {...rest}
            {...control}
            ref={attach}
            className="culmen-slider__input"
            type="range"
            min={min}
            max={max}
            step={step}
            {...(value === undefined ? { defaultValue } : { value })}
            aria-valuetext={format === undefined ? undefined : text}
            style={{ ...style, "--culmen-slider-percent": percent } as CSSProperties}
            onInput={(event) => {
              const input = event.currentTarget;
              const next = input.valueAsNumber;
              const details = changeFrom("input-change", event.nativeEvent);
              onValueChange?.(next, details);
              if (details.canceled) input.value = String(latest.current);
              else if (value === undefined) accept(next);
              onInput?.(event);
            }}
          />
          <output className="culmen-slider__value" htmlFor={control.id}>
            {text}
          </output>
        </div>
      )}
    </Field>
  );
}
