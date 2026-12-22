import { children, createUniqueId, For, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/radio-group";
import { changeFrom, createKept, createResetEffect, givenProp } from "../change.ts";

type RadioGroupSpecProps = SpecProps<typeof spec>;

export type RadioGroupOrientation = NonNullable<RadioGroupSpecProps["orientation"]>;

export interface RadioGroupItemData {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface RadioGroupProps
  extends
    RadioGroupSpecProps,
    Omit<JSX.FieldsetHTMLAttributes<HTMLFieldSetElement>, keyof RadioGroupSpecProps | "children"> {
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  items: readonly (string | RadioGroupItemData)[];
  name?: string;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string, details: ChangeDetails) => void;
}

export function RadioGroup(props: RadioGroupProps) {
  const merged = merge(
    { orientation: "vertical", required: false, disabled: false, invalid: false } as const,
    props,
  );
  const rest = omit(
    merged,
    "orientation",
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
  const name = () => merged.name ?? id;
  const kept = createKept<string | undefined>();
  const checked = () => (merged.value === undefined ? merged.defaultValue : merged.value);
  const items = () =>
    merged.items.map((entry): RadioGroupItemData =>
      typeof entry === "string" ? { value: entry, label: entry } : entry,
    );
  let root!: HTMLFieldSetElement;
  const show = (value: string | null | undefined) => {
    for (const radio of root.querySelectorAll<HTMLInputElement>(".culmen-radio-group__input"))
      radio.checked = radio.value === value;
  };
  createResetEffect(
    () => root,
    () => show(checked()),
  );
  const describedBy = () => {
    const ids = [
      description() === undefined ? [] : `${id}-description`,
      error() === undefined ? [] : `${id}-error`,
    ].flat();
    return ids.length === 0 ? undefined : ids.join(" ");
  };
  return (
    <fieldset
      {...rest}
      ref={root}
      class={["culmen-radio-group", merged.class]}
      role="radiogroup"
      aria-labelledby={`${id}-label`}
      aria-describedby={describedBy()}
      aria-orientation={merged.orientation}
      aria-required={merged.required ? "true" : undefined}
      aria-invalid={merged.invalid ? "true" : undefined}
      disabled={merged.disabled}
      data-orientation={merged.orientation}
      data-required={merged.required ? "" : undefined}
      data-disabled={merged.disabled ? "" : undefined}
      data-invalid={merged.invalid ? "" : undefined}
    >
      <legend class="culmen-radio-group__label" id={`${id}-label`}>
        {merged.label}
      </legend>
      <Show when={description() !== undefined}>
        <p class="culmen-radio-group__description" id={`${id}-description`}>
          {description()}
        </p>
      </Show>
      <div class="culmen-radio-group__items">
        <For each={items()} keyed={({ value }) => value}>
          {(item) => (
            <label
              class="culmen-radio-group__item"
              data-disabled={item().disabled ? "" : undefined}
            >
              <input
                class="culmen-radio-group__input"
                type="radio"
                name={name()}
                value={item().value}
                required={merged.required}
                disabled={item().disabled}
                {...givenProp(
                  "checked",
                  merged.value === undefined ? undefined : merged.value === item().value,
                  merged.defaultValue === item().value,
                )}
                onChange={(event) => {
                  const details = changeFrom("item-press", event);
                  merged.onValueChange?.(item().value, details);
                  if (!details.canceled)
                    kept.keep(
                      item().value,
                      root.form,
                      () =>
                        root.querySelector<HTMLInputElement>(".culmen-radio-group__input:checked")
                          ?.value,
                    );
                  const shown =
                    merged.value === undefined ? (kept.get() ?? merged.defaultValue) : merged.value;
                  if (details.canceled || merged.value !== undefined) show(shown);
                }}
              />
              <span class="culmen-radio-group__text">{item().label}</span>
            </label>
          )}
        </For>
      </div>
      <Show when={error() !== undefined}>
        <p class="culmen-radio-group__error" id={`${id}-error`}>
          {error()}
        </p>
      </Show>
    </fieldset>
  );
}
