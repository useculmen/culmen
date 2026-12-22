import { merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/text-area";
import { Field } from "../field/field.tsx";
import { callHandler, createTextChange, textChangeKeys } from "../change.ts";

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
  submitShortcut?: "mod+enter";
  onValueChange?: (value: string, details: ChangeDetails) => void;
}

const submitForm = (form: HTMLFormElement | null) => {
  const button = [...(form?.elements ?? [])].find(
    (element): element is HTMLButtonElement | HTMLInputElement =>
      element.matches("button, input") && (element as HTMLButtonElement).type === "submit",
  );
  if (button) button.click();
  else form?.requestSubmit();
};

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
    "submitShortcut",
    "onKeyDown",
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
        <textarea
          {...rest}
          {...control}
          class="culmen-text-area"
          data-size={merged.size}
          value={merged.value ?? merged.defaultValue ?? ""}
          onBeforeInput={text.onBeforeInput}
          onInput={text.onInput}
          onKeyDown={(event) => {
            callHandler(merged.onKeyDown, event);
            if (merged.submitShortcut === undefined || event.defaultPrevented) return;
            if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey) || event.isComposing)
              return;
            event.preventDefault();
            if (!event.repeat) submitForm(event.currentTarget.form);
          }}
        />
      )}
    </Field>
  );
}
