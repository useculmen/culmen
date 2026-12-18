import { For, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/native-select";
import { Field } from "../field/field.tsx";

type NativeSelectSpecProps = SpecProps<typeof spec>;

export type NativeSelectSize = NonNullable<NativeSelectSpecProps["size"]>;

export interface NativeSelectItemData {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface NativeSelectProps
  extends
    NativeSelectSpecProps,
    Omit<
      JSX.SelectHTMLAttributes<HTMLSelectElement>,
      keyof NativeSelectSpecProps | "value" | "children"
    > {
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  items: readonly (string | NativeSelectItemData)[];
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

export function NativeSelect(props: NativeSelectProps) {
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
    "value",
    "defaultValue",
    "onValueChange",
    "onChange",
  );
  const items = () =>
    merged.items.map((item) => (typeof item === "string" ? { value: item, label: item } : item));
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
        <div class="culmen-native-select" data-size={merged.size}>
          <select
            {...rest}
            {...control}
            class="culmen-native-select__input"
            value={
              merged.value ??
              merged.defaultValue ??
              (merged.placeholder === undefined ? undefined : "")
            }
            onChange={(event) => {
              const select = event.currentTarget;
              const next = select.value;
              if (merged.value !== undefined) select.value = merged.value;
              merged.onValueChange?.(next);
              if (typeof merged.onChange === "function") merged.onChange(event);
            }}
          >
            <Show when={merged.placeholder !== undefined}>
              <option class="culmen-native-select__placeholder" value="" hidden>
                {merged.placeholder}
              </option>
            </Show>
            <For each={items()}>
              {(item) => (
                <option value={item.value} disabled={item.disabled}>
                  {item.label}
                </option>
              )}
            </For>
          </select>
        </div>
      )}
    </Field>
  );
}
