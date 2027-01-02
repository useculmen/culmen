import { merge, omit, type ComponentProps } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from "@ui-sdk/solid/number-input";
import {
  numberFieldMessages,
  attributeChange,
  type ChangeDetails,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/number-field";
import { Field } from "../field/field.tsx";
import { useMessages } from "../locale/locale.tsx";

type NumberFieldSpecProps = SpecProps<typeof spec>;

export type NumberFieldSize = NonNullable<NumberFieldSpecProps["size"]>;

export interface NumberFieldProps
  extends
    NumberFieldSpecProps,
    Omit<
      ComponentProps<typeof NumberInputControl>,
      keyof NumberFieldSpecProps | "class" | "render" | "name" | "onChange"
    > {
  class?: string;
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  name?: string;
  min?: number;
  max?: number;
  step?: number;
  largeStep?: number;
  format?: Intl.NumberFormatOptions;
  locale?: string;
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null, details: ChangeDetails) => void;
  decrementLabel?: string;
  incrementLabel?: string;
}

export function NumberField(props: NumberFieldProps) {
  const { locale, t } = useMessages(numberFieldMessages);
  const merged = merge(
    {
      size: "md",
      required: false,
      disabled: false,
      invalid: false,
    } as const,
    props,
  );
  const rest = omit(
    merged,
    "size",
    "required",
    "disabled",
    "invalid",
    "label",
    "description",
    "error",
    "class",
    "name",
    "min",
    "max",
    "step",
    "largeStep",
    "format",
    "locale",
    "value",
    "defaultValue",
    "onValueChange",
    "decrementLabel",
    "incrementLabel",
  );
  const options = () => {
    const entries = Object.entries({
      name: merged.name,
      min: merged.min,
      max: merged.max,
      step: merged.step,
      largeStep: merged.largeStep,
      format: merged.format,
      locale: merged.locale ?? locale(),
    }).filter(([, value]) => value !== undefined);
    return {
      ...Object.fromEntries(entries),
      ...(merged.value === undefined
        ? { defaultValue: merged.defaultValue ?? null }
        : { value: merged.value }),
    };
  };
  return (
    <Field
      class={merged.class}
      control={rest}
      label={merged.label}
      description={merged.description}
      error={merged.error}
      required={merged.required}
      disabled={merged.disabled}
      invalid={merged.invalid}
    >
      {(control) => (
        <NumberInput
          {...options()}
          class="culmen-number-field"
          data-size={merged.size}
          required={merged.required}
          disabled={merged.disabled}
          onValueChange={(value: number | null, details: ChangeDetails) =>
            merged.onValueChange?.(value, attributeChange(details))
          }
        >
          <NumberInputGroup class="culmen-number-field__group">
            <NumberInputDecrement
              class="culmen-number-field__decrement"
              aria-label={merged.decrementLabel ?? t("numberField.decrement")}
            />
            <NumberInputControl {...rest} {...control} class="culmen-number-field__input" />
            <NumberInputIncrement
              class="culmen-number-field__increment"
              aria-label={merged.incrementLabel ?? t("numberField.increment")}
            />
          </NumberInputGroup>
        </NumberInput>
      )}
    </Field>
  );
}
