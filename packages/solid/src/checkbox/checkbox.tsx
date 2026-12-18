import { merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/checkbox";

type CheckboxSpecProps = SpecProps<typeof spec>;

export interface CheckboxProps
  extends
    CheckboxSpecProps,
    Omit<
      JSX.InputHTMLAttributes<HTMLInputElement>,
      keyof CheckboxSpecProps | "type" | "checked" | "children"
    > {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  children: JSX.Element;
}

export function Checkbox(props: CheckboxProps) {
  const merged = merge({ required: false, disabled: false, invalid: false } as const, props);
  const rest = omit(
    merged,
    "required",
    "disabled",
    "invalid",
    "checked",
    "defaultChecked",
    "onCheckedChange",
    "onChange",
    "class",
    "children",
  );
  return (
    <label
      class={["culmen-checkbox", merged.class]}
      data-disabled={merged.disabled ? "" : undefined}
      data-invalid={merged.invalid ? "" : undefined}
    >
      <input
        {...rest}
        type="checkbox"
        class="culmen-checkbox__input"
        required={merged.required}
        disabled={merged.disabled}
        aria-invalid={merged.invalid ? "true" : undefined}
        checked={merged.checked ?? merged.defaultChecked ?? false}
        onChange={(event) => {
          const next = event.currentTarget.checked;
          if (merged.checked !== undefined) event.currentTarget.checked = merged.checked;
          merged.onCheckedChange?.(next);
          if (typeof merged.onChange === "function") merged.onChange(event);
        }}
      />
      <span class="culmen-checkbox__label">{merged.children}</span>
    </label>
  );
}
