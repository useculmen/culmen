import { createUniqueId, For, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/segmented-control";
import type { IconSource } from "@culmen/icons";
import { createHelp } from "../help.ts";
import { Icon } from "../icon/icon.tsx";
import { createRadioChoice } from "../radio-choice.ts";

type SegmentedControlSpecProps = SpecProps<typeof spec>;

export type SegmentedControlSize = NonNullable<SegmentedControlSpecProps["size"]>;

export interface SegmentedControlItemData {
  value: string;
  label: string;
  icon?: IconSource;
  disabled?: boolean;
}

export interface SegmentedControlProps
  extends
    SegmentedControlSpecProps,
    Omit<
      JSX.FieldsetHTMLAttributes<HTMLFieldSetElement>,
      keyof SegmentedControlSpecProps | "children"
    > {
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  items: readonly (string | SegmentedControlItemData)[];
  name?: string;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string, details: ChangeDetails) => void;
}

export function SegmentedControl(props: SegmentedControlProps) {
  const merged = merge(
    { size: "md", labelHidden: false, required: false, disabled: false, invalid: false } as const,
    props,
  );
  const rest = omit(
    merged,
    "size",
    "labelHidden",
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
  const items = () =>
    merged.items.map((entry): SegmentedControlItemData =>
      typeof entry === "string" ? { value: entry, label: entry } : entry,
    );
  let root!: HTMLFieldSetElement;
  const choice = createRadioChoice(merged, () => root);
  return (
    <fieldset
      {...rest}
      ref={root}
      class={["culmen-segmented-control", merged.class]}
      role="radiogroup"
      aria-labelledby={`${id}-label`}
      aria-describedby={help.describedBy()}
      aria-required={merged.required ? "true" : undefined}
      aria-invalid={merged.invalid ? "true" : undefined}
      disabled={merged.disabled}
      data-size={merged.size}
      data-label-hidden={merged.labelHidden ? "" : undefined}
      data-required={merged.required ? "" : undefined}
      data-disabled={merged.disabled ? "" : undefined}
      data-invalid={merged.invalid ? "" : undefined}
    >
      <legend class="culmen-segmented-control__label" id={`${id}-label`}>
        {merged.label}
      </legend>
      <Show when={help.description() !== undefined}>
        <p class="culmen-segmented-control__description" id={`${id}-description`}>
          {help.description()}
        </p>
      </Show>
      <div class="culmen-segmented-control__items">
        <For each={items()} keyed={({ value }) => value}>
          {(item) => (
            <label
              class="culmen-segmented-control__item"
              data-disabled={item().disabled ? "" : undefined}
            >
              <input
                class="culmen-segmented-control__input"
                type="radio"
                name={merged.name ?? id}
                value={item().value}
                required={merged.required}
                aria-invalid="false"
                disabled={item().disabled}
                {...choice.given(item().value)}
                onChange={(event) => choice.pick(item().value, event)}
              />
              <Show when={item().icon}>{(icon) => <Icon icon={icon()} decorative />}</Show>
              <span class="culmen-segmented-control__text">{item().label}</span>
            </label>
          )}
        </For>
      </div>
      <Show when={help.error() !== undefined}>
        <p class="culmen-segmented-control__error" id={`${id}-error`}>
          {help.error()}
        </p>
      </Show>
    </fieldset>
  );
}
