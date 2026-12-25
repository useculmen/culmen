import { createUniqueId, For, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/radio-group";
import { createHelp } from "../help.ts";
import { createRadioChoice } from "../radio-choice.ts";

type RadioGroupSpecProps = SpecProps<typeof spec>;

export type RadioGroupOrientation = NonNullable<RadioGroupSpecProps["orientation"]>;

export interface RadioGroupItemData {
  value: string;
  label: string;
  description?: string;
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
  const help = createHelp(id, merged);
  const name = () => merged.name ?? id;
  const items = () =>
    merged.items.map((entry): RadioGroupItemData =>
      typeof entry === "string" ? { value: entry, label: entry } : entry,
    );
  let root!: HTMLFieldSetElement;
  const choice = createRadioChoice(merged, () => root);
  return (
    <fieldset
      {...rest}
      ref={root}
      class={["culmen-radio-group", merged.class]}
      role="radiogroup"
      aria-labelledby={`${id}-label`}
      aria-describedby={help.describedBy()}
      aria-orientation={merged.orientation}
      aria-required={merged.required ? "true" : undefined}
      aria-invalid={merged.invalid ? "true" : undefined}
      disabled={merged.disabled}
      data-orientation={merged.orientation}
      data-card={merged.card ? "" : undefined}
      data-required={merged.required ? "" : undefined}
      data-disabled={merged.disabled ? "" : undefined}
      data-invalid={merged.invalid ? "" : undefined}
    >
      <legend class="culmen-radio-group__label" id={`${id}-label`}>
        {merged.label}
      </legend>
      <Show when={help.description() !== undefined}>
        <p class="culmen-radio-group__description" id={`${id}-description`}>
          {help.description()}
        </p>
      </Show>
      <div class="culmen-radio-group__items">
        <For each={items()} keyed={({ value }) => value}>
          {(item) => {
            const own = createUniqueId();
            return (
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
                  aria-invalid="false"
                  disabled={item().disabled}
                  aria-labelledby={item().description ? `${own}-text` : undefined}
                  aria-describedby={item().description ? `${own}-help` : undefined}
                  {...choice.given(item().value)}
                  onChange={(event) => choice.pick(item().value, event)}
                />
                <span
                  class="culmen-radio-group__text"
                  id={item().description ? `${own}-text` : undefined}
                >
                  {item().label}
                </span>
                <Show when={item().description}>
                  <span class="culmen-radio-group__item-description" id={`${own}-help`}>
                    {item().description}
                  </span>
                </Show>
              </label>
            );
          }}
        </For>
      </div>
      <Show when={help.error() !== undefined}>
        <p class="culmen-radio-group__error" id={`${id}-error`}>
          {help.error()}
        </p>
      </Show>
    </fieldset>
  );
}
