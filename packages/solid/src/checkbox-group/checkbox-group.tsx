import {
  children,
  createEffect,
  createSignal,
  createUniqueId,
  For,
  merge,
  omit,
  Show,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/checkbox-group";
import { createResetEffect } from "../change.ts";
import { Checkbox } from "../checkbox/checkbox.tsx";

type CheckboxGroupSpecProps = SpecProps<typeof spec>;

export type CheckboxGroupOrientation = NonNullable<CheckboxGroupSpecProps["orientation"]>;

export interface CheckboxGroupItemData {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface CheckboxGroupProps
  extends
    CheckboxGroupSpecProps,
    Omit<
      JSX.FieldsetHTMLAttributes<HTMLFieldSetElement>,
      keyof CheckboxGroupSpecProps | "children"
    > {
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  items: readonly (string | CheckboxGroupItemData)[];
  name?: string;
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[], details: ChangeDetails) => void;
}

export function CheckboxGroup(props: CheckboxGroupProps) {
  const merged = merge(
    {
      orientation: "vertical",
      card: false,
      required: false,
      disabled: false,
      invalid: false,
    } as const,
    props,
  );
  const rest = omit(
    merged,
    "orientation",
    "card",
    "required",
    "disabled",
    "invalid",
    "label",
    "description",
    "error",
    "items",
    "name",
    "value",
    "defaultValue",
    "onValueChange",
    "class",
  );
  const id = createUniqueId();
  const description = children(() => merged.description);
  const error = children(() => merged.error);
  const [chosen, setChosen] = createSignal<readonly string[]>();
  const entries = () =>
    merged.items.map((entry): CheckboxGroupItemData =>
      typeof entry === "string" ? { value: entry, label: entry } : entry,
    );
  const isEmpty = () => {
    const values = merged.value ?? chosen() ?? merged.defaultValue ?? [];
    return !entries().some(({ value, disabled }) => !disabled && values.includes(value));
  };
  let root!: HTMLFieldSetElement;
  const boxes = () => [...root.querySelectorAll<HTMLInputElement>(".culmen-checkbox__input")];
  const checkedValues = () =>
    boxes()
      .filter(({ checked }) => checked)
      .map(({ value }) => value);
  const follow = (value: readonly string[] | undefined) => {
    if (value) for (const box of boxes()) box.checked = value.includes(box.value);
    setChosen(checkedValues());
  };
  createEffect(
    () => ({ items: entries(), value: merged.value, defaultValue: merged.defaultValue }),
    ({ value }) => follow(value),
  );
  createResetEffect(
    () => root,
    () => follow(merged.value),
  );
  const describedBy = () => {
    const ids = [
      description() === undefined ? [] : `${id}-description`,
      error() === undefined ? [] : `${id}-error`,
    ].flat();
    return ids.length === 0 ? undefined : ids.join(" ");
  };
  const change = (value: string, isOn: boolean, details: ChangeDetails) => {
    const others = (merged.value ?? checkedValues()).filter((other) => other !== value);
    const next = isOn ? [...others, value] : others;
    merged.onValueChange?.(next, details);
    if (!details.canceled && merged.value === undefined) setChosen(next);
  };
  return (
    <fieldset
      {...rest}
      ref={root}
      class={["culmen-checkbox-group", merged.class]}
      aria-labelledby={`${id}-label`}
      aria-describedby={describedBy()}
      disabled={merged.disabled}
      data-orientation={merged.orientation}
      data-card={merged.card ? "" : undefined}
      data-required={merged.required ? "" : undefined}
      data-disabled={merged.disabled ? "" : undefined}
      data-invalid={merged.invalid ? "" : undefined}
    >
      <legend class="culmen-checkbox-group__label" id={`${id}-label`}>
        {merged.label}
      </legend>
      <Show when={description() !== undefined}>
        <p class="culmen-checkbox-group__description" id={`${id}-description`}>
          {description()}
        </p>
      </Show>
      <div class="culmen-checkbox-group__items">
        <For each={entries()} keyed={({ value }) => value}>
          {(item) => (
            <Checkbox
              card={merged.card}
              description={item().description}
              name={merged.name}
              value={item().value}
              required={merged.required && isEmpty()}
              disabled={merged.disabled || (item().disabled ?? false)}
              invalid={merged.invalid}
              checked={merged.value?.includes(item().value)}
              defaultChecked={merged.defaultValue?.includes(item().value)}
              onCheckedChange={(isOn, details) => change(item().value, isOn, details)}
            >
              {item().label}
            </Checkbox>
          )}
        </For>
      </div>
      <Show when={error() !== undefined}>
        <p class="culmen-checkbox-group__error" id={`${id}-error`}>
          {error()}
        </p>
      </Show>
    </fieldset>
  );
}
