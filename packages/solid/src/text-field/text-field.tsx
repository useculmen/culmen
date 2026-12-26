import { merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/text-field";
import { Field } from "../field/field.tsx";
import { createTextChange, textChangeKeys } from "../change.ts";
import { GroupedInput } from "./grouped-input.tsx";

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
  groups?: number | readonly number[];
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
    "groups",
    ...textChangeKeys,
  );
  const text = createTextChange(merged);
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
        <Show
          when={merged.groups}
          fallback={
            <input
              {...rest}
              {...control}
              {...text.given()}
              class="culmen-text-field"
              data-size={merged.size}
              onBeforeInput={text.onBeforeInput}
              onInput={text.onInput}
            />
          }
        >
          {(groups) => (
            <GroupedInput
              {...rest}
              {...control}
              class="culmen-text-field"
              data-size={merged.size}
              groups={groups()}
              value={merged.value}
              defaultValue={merged.defaultValue}
              onValueChange={merged.onValueChange}
              onBeforeInput={merged.onBeforeInput}
              onInput={merged.onInput}
            />
          )}
        </Show>
      )}
    </Field>
  );
}
