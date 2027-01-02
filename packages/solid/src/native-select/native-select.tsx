import { For, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/native-select";
import { Field } from "../field/field.tsx";
import {
  createDefaultEffect,
  createKept,
  createResetEffect,
  createSelectChange,
} from "../change.ts";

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
  onValueChange?: (value: string, details: ChangeDetails) => void;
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
  const kept = createKept<string>();
  const change = createSelectChange(
    () => merged,
    () => merged.onValueChange,
    kept,
  );
  let select!: HTMLSelectElement;
  createDefaultEffect(
    () => merged,
    kept,
    (value) => {
      select.value = value;
    },
  );
  createResetEffect(
    () => select,
    () => {
      if (merged.value !== undefined) select.value = merged.value;
    },
  );
  const items = () =>
    merged.items.map((item) => (typeof item === "string" ? { value: item, label: item } : item));
  const choices = () =>
    [merged.placeholder ?? [], items().map(({ label }) => label)].flat().join("\n");
  return (
    <Field
      class={merged.class}
      control={rest}
      label={merged.label}
      description={merged.description}
      error={merged.error}
      required={merged.required}
      disabled={merged.disabled}
      invalid={merged.invalid}
    >
      {(control) => (
        <div class="culmen-native-select" data-size={merged.size} data-choices={choices()}>
          <select
            {...rest}
            {...control}
            aria-invalid={control["aria-invalid"] ?? "false"}
            ref={select}
            class="culmen-native-select__input"
            {...(merged.value === undefined ? {} : { value: merged.value })}
            onChange={(event) => {
              change(event);
              if (merged.value !== undefined) event.currentTarget.value = merged.value;
              if (typeof merged.onChange === "function") merged.onChange(event);
            }}
          >
            <Show when={merged.placeholder !== undefined}>
              <option class="culmen-native-select__placeholder" value="" hidden>
                {merged.placeholder}
              </option>
            </Show>
            <For each={items()} keyed={({ value }) => value}>
              {(item) => (
                <option
                  value={item().value}
                  disabled={item().disabled}
                  defaultSelected={
                    merged.value === undefined && item().value === merged.defaultValue
                  }
                >
                  {item().label}
                </option>
              )}
            </For>
          </select>
        </div>
      )}
    </Field>
  );
}
