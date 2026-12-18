import { merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/text-area";
import { Field } from "../field/field.tsx";

type TextAreaSpecProps = SpecProps<typeof spec>;

export type TextAreaSize = NonNullable<TextAreaSpecProps["size"]>;

export interface TextAreaProps
  extends
    TextAreaSpecProps,
    Omit<
      JSX.TextareaHTMLAttributes<HTMLTextAreaElement>,
      keyof TextAreaSpecProps | "value" | "children"
    > {
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

export function TextArea(props: TextAreaProps) {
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
    "value",
    "defaultValue",
    "onValueChange",
    "onInput",
  );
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
        <textarea
          {...rest}
          {...control}
          class="culmen-text-area"
          data-size={merged.size}
          value={merged.value ?? merged.defaultValue ?? ""}
          onInput={(event) => {
            merged.onValueChange?.(event.currentTarget.value);
            if (typeof merged.onInput === "function") merged.onInput(event);
          }}
        />
      )}
    </Field>
  );
}
