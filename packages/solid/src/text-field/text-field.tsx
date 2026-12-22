import { merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/text-field";
import { Field } from "../field/field.tsx";
import { createTextChange, textChangeKeys } from "../change.ts";

type TextFieldSpecProps = SpecProps<typeof spec>;

export type TextFieldSize = NonNullable<TextFieldSpecProps["size"]>;

export interface TextFieldProps
  extends
    TextFieldSpecProps,
    Omit<
      JSX.InputHTMLAttributes<HTMLInputElement>,
      keyof TextFieldSpecProps | "value" | "children"
    > {
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: ChangeDetails) => void;
}

export function TextField(props: TextFieldProps) {
  const merged = merge(
    { size: "md", required: false, disabled: false, invalid: false } as const,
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
    ...textChangeKeys,
  );
  const text = createTextChange(merged);
  return (
    <Field
      class={merged.class}
      label={merged.label}
      description={merged.description}
      error={merged.error}
      required={merged.required}
      disabled={merged.disabled}
      invalid={merged.invalid}
    >
      {(control) => (
        <input
          {...rest}
          {...control}
          class="culmen-text-field"
          data-size={merged.size}
          value={merged.value ?? merged.defaultValue ?? ""}
          onBeforeInput={text.onBeforeInput}
          onInput={text.onInput}
        />
      )}
    </Field>
  );
}
