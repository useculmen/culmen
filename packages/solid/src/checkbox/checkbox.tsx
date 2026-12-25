import { children, createEffect, createUniqueId, merge, omit, Show } from "solid-js";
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
  description?: JSX.Element;
  error?: JSX.Element;
  children: JSX.Element;
}

export function Checkbox(props: CheckboxProps) {
  const merged = merge(
    {
      card: false,
      required: false,
      disabled: false,
      invalid: false,
      indeterminate: false,
    } as const,
    props,
  );
  const rest = omit(
    merged,
    "card",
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
    "description",
    "error",
  );
  const id = createUniqueId();
  const description = children(() => merged.description);
  const error = children(() => merged.error);
  const hasDescription = () => description() !== undefined;
  const hasError = () => error() !== undefined;
  const detailIds = () =>
    [hasDescription() && `${id}-description`, hasError() && `${id}-error`]
      .filter(Boolean)
      .join(" ");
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
      data-card={merged.card ? "" : undefined}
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
        {...(detailIds()
          ? {
              "aria-labelledby": `${id}-label`,
              "aria-describedby": [detailIds(), merged["aria-describedby"] || []].flat().join(" "),
            }
          : {})}
        aria-invalid={merged.invalid ? "true" : "false"}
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
      <span class="culmen-checkbox__label" id={detailIds() ? `${id}-label` : undefined}>
        {merged.children}
      </span>
      <Show when={hasDescription()}>
        <span class="culmen-checkbox__description" id={`${id}-description`}>
          {description()}
        </span>
      </Show>
      <Show when={hasError()}>
        <span class="culmen-checkbox__error" id={`${id}-error`}>
          {error()}
        </span>
      </Show>
    </label>
  );
}
