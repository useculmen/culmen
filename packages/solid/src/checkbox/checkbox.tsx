import { createEffect, merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/checkbox";
import { changeFrom, givenProp } from "../change.ts";

type CheckboxSpecProps = SpecProps<typeof spec>;

export interface CheckboxProps
  extends
    CheckboxSpecProps,
    Omit<
      JSX.InputHTMLAttributes<HTMLInputElement>,
      keyof CheckboxSpecProps | "type" | "checked" | "children"
    > {
  checked?: boolean | undefined;
  defaultChecked?: boolean | undefined;
  indeterminate?: boolean;
  onCheckedChange?: (checked: boolean, details: ChangeDetails) => void;
  children: JSX.Element;
}

export function Checkbox(props: CheckboxProps) {
  const merged = merge(
    { required: false, disabled: false, invalid: false, indeterminate: false } as const,
    props,
  );
  const rest = omit(
    merged,
    "required",
    "disabled",
    "invalid",
    "checked",
    "defaultChecked",
    "indeterminate",
    "onCheckedChange",
    "onChange",
    "class",
    "children",
  );
  let input!: HTMLInputElement;
  createEffect(
    () => merged.indeterminate,
    (indeterminate) => {
      input.indeterminate = indeterminate;
    },
  );
  return (
    <label
      class={["culmen-checkbox", merged.class]}
      data-disabled={merged.disabled ? "" : undefined}
      data-invalid={merged.invalid ? "" : undefined}
    >
      <input
        {...rest}
        ref={input}
        {...givenProp("checked", merged.checked, merged.defaultChecked)}
        type="checkbox"
        class="culmen-checkbox__input"
        required={merged.required}
        disabled={merged.disabled}
        aria-invalid={merged.invalid ? "true" : undefined}
        onChange={(event) => {
          const next = event.currentTarget.checked;
          if (merged.checked !== undefined) event.currentTarget.checked = merged.checked;
          const details = changeFrom("press", event);
          merged.onCheckedChange?.(next, details);
          event.currentTarget.indeterminate = merged.indeterminate;
          if (details.canceled) event.currentTarget.checked = merged.checked ?? !next;
          if (typeof merged.onChange === "function") merged.onChange(event);
        }}
      />
      <span class="culmen-checkbox__label">{merged.children}</span>
    </label>
  );
}
