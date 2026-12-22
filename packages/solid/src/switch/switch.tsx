import { merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/switch";
import { changeFrom, givenProp } from "../change.ts";

type SwitchSpecProps = SpecProps<typeof spec>;

export interface SwitchProps
  extends
    SwitchSpecProps,
    Omit<
      JSX.InputHTMLAttributes<HTMLInputElement>,
      keyof SwitchSpecProps | "type" | "role" | "checked" | "children"
    > {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean, details: ChangeDetails) => void;
  children: JSX.Element;
}

export function Switch(props: SwitchProps) {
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
      class={["culmen-switch", merged.class]}
      data-disabled={merged.disabled ? "" : undefined}
      data-invalid={merged.invalid ? "" : undefined}
    >
      <input
        {...rest}
        {...givenProp("checked", merged.checked, merged.defaultChecked)}
        type="checkbox"
        role="switch"
        class="culmen-switch__input"
        required={merged.required}
        disabled={merged.disabled}
        aria-invalid={merged.invalid ? "true" : undefined}
        onChange={(event) => {
          const next = event.currentTarget.checked;
          if (merged.checked !== undefined) event.currentTarget.checked = merged.checked;
          const details = changeFrom("press", event);
          merged.onCheckedChange?.(next, details);
          if (details.canceled) event.currentTarget.checked = merged.checked ?? !next;
          if (typeof merged.onChange === "function") merged.onChange(event);
        }}
      />
      <span class="culmen-switch__label">{merged.children}</span>
    </label>
  );
}
