import { createSignal, merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/slider";
import { Field } from "../field/field.tsx";
import { useMessages } from "../locale/locale.tsx";
import { changeFrom, createResetEffect } from "../change.ts";

type SliderSpecProps = SpecProps<typeof spec>;

export interface SliderProps
  extends
    SliderSpecProps,
    Omit<
      JSX.InputHTMLAttributes<HTMLInputElement>,
      | keyof SliderSpecProps
      | "type"
      | "value"
      | "defaultValue"
      | "min"
      | "max"
      | "step"
      | "required"
    > {
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  min?: number;
  max?: number;
  step?: number;
  format?: Intl.NumberFormatOptions;
  locale?: string;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number, details: ChangeDetails) => void;
}

export function Slider(props: SliderProps) {
  const { locale } = useMessages({});
  const merged = merge(
    { disabled: false, invalid: false, min: 0, max: 100, step: 1 } as const,
    props,
  );
  const rest = omit(
    merged,
    "disabled",
    "invalid",
    "label",
    "description",
    "error",
    "class",
    "min",
    "max",
    "step",
    "format",
    "locale",
    "value",
    "defaultValue",
    "onValueChange",
    "onInput",
  );
  const [moved, setMoved] = createSignal(
    () => merged.defaultValue ?? (merged.min + merged.max) / 2,
  );
  const current = () => merged.value ?? moved();
  let input!: HTMLInputElement;
  createResetEffect(
    () => input,
    () => setMoved(input.valueAsNumber),
  );
  const text = () =>
    new Intl.NumberFormat(merged.locale ?? locale(), merged.format).format(current());
  const percent = () => `${((current() - merged.min) / (merged.max - merged.min || 1)) * 100}%`;
  return (
    <Field
      class={merged.class}
      control={rest}
      label={merged.label}
      description={merged.description}
      error={merged.error}
      disabled={merged.disabled}
      invalid={merged.invalid}
    >
      {(control) => (
        <div class="culmen-slider">
          <input
            {...rest}
            {...control}
            ref={input}
            class="culmen-slider__input"
            type="range"
            min={props.min}
            max={props.max}
            step={props.step}
            defaultValue={merged.defaultValue}
            value={current()}
            aria-valuetext={merged.format === undefined ? undefined : text()}
            style={{ "--culmen-slider-percent": percent() }}
            onInput={(event) => {
              const next = input.valueAsNumber;
              const details = changeFrom("input-change", event);
              merged.onValueChange?.(next, details);
              if (details.canceled || merged.value !== undefined) input.value = String(current());
              if (!details.canceled) setMoved(next);
              if (typeof merged.onInput === "function") merged.onInput(event);
            }}
          />
          <output class="culmen-slider__value" for={control.id}>
            {text()}
          </output>
        </div>
      )}
    </Field>
  );
}
