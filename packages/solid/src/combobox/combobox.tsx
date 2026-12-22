import { createSignal, For, merge, omit, type ComponentProps } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  Combobox as UiCombobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from "@ui-sdk/solid/combobox";
import {
  comboboxMessages,
  attributeChange,
  type ChangeDetails,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/combobox";
import { Field } from "../field/field.tsx";
import { useMessages } from "../locale/locale.tsx";

type ComboboxSpecProps = SpecProps<typeof spec>;

export type ComboboxSize = NonNullable<ComboboxSpecProps["size"]>;

export interface ComboboxItemData {
  value: string;
  label: string;
  keywords?: string[];
  disabled?: boolean;
}

export interface ComboboxProps
  extends
    ComboboxSpecProps,
    Omit<ComponentProps<typeof ComboboxInput>, keyof ComboboxSpecProps | "name" | "class"> {
  class?: string;
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  items: readonly (string | ComboboxItemData)[];
  name?: string;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null, details: ChangeDetails) => void;
  emptyMessage?: JSX.Element;
  triggerLabel?: string;
}

export function Combobox(props: ComboboxProps) {
  const { t } = useMessages(comboboxMessages);
  const merged = merge(
    {
      size: "md",
      required: false,
      disabled: false,
      invalid: false,
    } as const,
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
    "name",
    "value",
    "defaultValue",
    "onValueChange",
    "emptyMessage",
    "triggerLabel",
  );
  const items = () =>
    merged.items.map((item) => (typeof item === "string" ? { value: item, label: item } : item));
  const [chosen, setChosen] = createSignal(merged.defaultValue ?? null);
  const [typed, setTyped] = createSignal<string | null>(null);
  const selected = () => (merged.value === undefined ? chosen() : merged.value);
  const query = () => typed() ?? items().find((item) => item.value === selected())?.label ?? "";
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
        <UiCombobox
          {...state()}
          items={items()}
          required={merged.required}
          disabled={merged.disabled}
          query={query()}
          onQueryChange={(next, details) => setTyped(details.reason === "item-press" ? null : next)}
          onValueChange={(value: string | null, details: ChangeDetails) => {
            merged.onValueChange?.(value, attributeChange(details));
            if (!details.canceled) setChosen(value);
          }}
        >
          <div class="culmen-combobox" data-size={merged.size}>
            <ComboboxInput {...rest} {...control} class="culmen-combobox__input" />
            <ComboboxTrigger
              class="culmen-combobox__trigger"
              aria-label={merged.triggerLabel ?? t("combobox.trigger")}
            />
          </div>
          <ComboboxContent class="culmen-combobox__content">
            <ComboboxList>
              <For each={items()}>
                {(item) => (
                  <ComboboxItem
                    class="culmen-combobox__item"
                    value={item.value}
                    label={item.label}
                    keywords={"keywords" in item ? (item.keywords ?? []) : []}
                    disabled={item.disabled ?? false}
                  >
                    {item.label}
                  </ComboboxItem>
                )}
              </For>
            </ComboboxList>
            <ComboboxEmpty class="culmen-combobox__empty">
              {merged.emptyMessage ?? t("combobox.empty")}
            </ComboboxEmpty>
          </ComboboxContent>
        </UiCombobox>
      )}
    </Field>
  );
}
