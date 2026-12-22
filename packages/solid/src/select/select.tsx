import { For, merge, omit, type ComponentProps } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  Select as UiSelect,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/solid/select";
import { attributeChange, type ChangeDetails, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/select";
import { Field } from "../field/field.tsx";

type SelectSpecProps = SpecProps<typeof spec>;

export type SelectSize = NonNullable<SelectSpecProps["size"]>;

export interface SelectItemData {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps
  extends
    SelectSpecProps,
    Omit<
      ComponentProps<typeof SelectTrigger>,
      keyof SelectSpecProps | "value" | "children" | "name" | "type" | "class"
    > {
  class?: string;
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  items: readonly (string | SelectItemData)[];
  placeholder?: string;
  name?: string;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null, details: ChangeDetails) => void;
}

export function Select(props: SelectProps) {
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
    "items",
    "placeholder",
    "name",
    "value",
    "defaultValue",
    "onValueChange",
  );
  const items = () =>
    merged.items.map((item) => (typeof item === "string" ? { value: item, label: item } : item));
  const state = () => ({
    ...(merged.value === undefined
      ? { defaultValue: merged.defaultValue ?? null }
      : { value: merged.value }),
    ...(merged.name === undefined ? {} : { name: merged.name }),
  });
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
        <UiSelect
          {...state()}
          items={items()}
          placeholder={merged.placeholder ?? ""}
          required={merged.required}
          disabled={merged.disabled}
          onValueChange={(value: string | null, details: ChangeDetails) =>
            merged.onValueChange?.(value, attributeChange(details))
          }
        >
          <SelectTrigger
            {...rest}
            id={control.id}
            aria-labelledby={control["aria-labelledby"]}
            aria-describedby={control["aria-describedby"]}
            aria-invalid={control["aria-invalid"]}
            class="culmen-select"
            data-size={merged.size}
          >
            <SelectValue class="culmen-select__value" />
          </SelectTrigger>
          <SelectContent class="culmen-select__content">
            <For each={items()}>
              {(item) => (
                <SelectItem
                  class="culmen-select__item"
                  value={item.value}
                  disabled={item.disabled ?? false}
                >
                  {item.label}
                </SelectItem>
              )}
            </For>
          </SelectContent>
        </UiSelect>
      )}
    </Field>
  );
}
