import { children, createUniqueId, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/field";

type FieldSpecProps = SpecProps<typeof spec>;

export interface FieldControlProps {
  readonly id: string;
  readonly "aria-labelledby": string;
  readonly "aria-describedby": string | undefined;
  readonly "aria-invalid": "true" | undefined;
  readonly required: boolean;
  readonly disabled: boolean;
}

export type FieldControlIds = Pick<
  JSX.InputHTMLAttributes<HTMLInputElement>,
  "id" | "aria-describedby"
>;

export interface FieldProps
  extends
    FieldSpecProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof FieldSpecProps | "children"> {
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  control?: FieldControlIds | undefined;
  children: (control: FieldControlProps) => JSX.Element;
}

export function Field(props: FieldProps) {
  const merged = merge({ required: false, disabled: false, invalid: false } as const, props);
  const rest = omit(
    merged,
    "required",
    "disabled",
    "invalid",
    "label",
    "description",
    "error",
    "control",
    "children",
    "class",
  );
  const id = createUniqueId();
  const description = children(() => merged.description);
  const error = children(() => merged.error);
  const control: FieldControlProps = {
    get id() {
      return merged.control?.id || `${id}-control`;
    },
    "aria-labelledby": `${id}-label`,
    get "aria-describedby"() {
      const ids = [
        description() === undefined ? [] : `${id}-description`,
        error() === undefined ? [] : `${id}-error`,
        merged.control?.["aria-describedby"] || [],
      ].flat();
      return ids.length === 0 ? undefined : ids.join(" ");
    },
    get "aria-invalid"() {
      return merged.invalid ? "true" : undefined;
    },
    get required() {
      return merged.required;
    },
    get disabled() {
      return merged.disabled;
    },
  };
  return (
    <div
      {...rest}
      class={["culmen-field", merged.class]}
      data-required={merged.required ? "" : undefined}
      data-disabled={merged.disabled ? "" : undefined}
      data-invalid={merged.invalid ? "" : undefined}
    >
      <label class="culmen-field__label" id={control["aria-labelledby"]} for={control.id}>
        {merged.label}
      </label>
      {merged.children(control)}
      <Show when={description() !== undefined}>
        <p class="culmen-field__description" id={`${id}-description`}>
          {description()}
        </p>
      </Show>
      <Show when={error() !== undefined}>
        <p class="culmen-field__error" id={`${id}-error`}>
          {error()}
        </p>
      </Show>
    </div>
  );
}
