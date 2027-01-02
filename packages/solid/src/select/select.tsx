import { createMemo, merge, omit, Show, type ComponentProps } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  Select as UiSelect,
  SelectClear,
  SelectContent,
  SelectEmpty,
  SelectGroup,
  SelectGroupLabel,
  SelectInput,
  SelectItem,
  SelectList,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/solid/select";
import {
  choiceScore,
  attributeChange,
  groupChoices,
  keepEqual,
  type ChoiceGroup,
  selectMessages,
  type ChangeDetails,
  type Choice,
  type Choices,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/select";
import { ChoiceList } from "../choice-list.tsx";
import { Field } from "../field/field.tsx";
import { useMessages } from "../locale/locale.tsx";

type SelectSpecProps = SpecProps<typeof spec>;

export type SelectSize = NonNullable<SelectSpecProps["size"]>;

export type SelectItemData = Choice;

type SelectValueOf<Multiple extends boolean> = Multiple extends true ? string[] : string | null;

export interface SelectProps<Multiple extends boolean = false>
  extends
    SelectSpecProps,
    Omit<
      ComponentProps<typeof SelectTrigger>,
      keyof SelectSpecProps | "value" | "children" | "name" | "type" | "class" | "render"
    > {
  class?: string;
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  items: Choices;
  placeholder?: string;
  name?: string;
  multiple?: Multiple;
  searchable?: boolean;
  clearable?: boolean;
  value?: SelectValueOf<Multiple>;
  defaultValue?: SelectValueOf<Multiple>;
  onValueChange?: (value: SelectValueOf<Multiple>, details: ChangeDetails) => void;
}

function Option(props: { item: Choice }) {
  return (
    <SelectItem
      class="culmen-select__item"
      value={props.item.value}
      label={props.item.label}
      disabled={props.item.disabled ?? false}
    >
      {props.item.label}
    </SelectItem>
  );
}

function Group(props: { label: string; children: JSX.Element }) {
  return (
    <SelectGroup class="culmen-select__group">
      <SelectGroupLabel class="culmen-select__group-label">{props.label}</SelectGroupLabel>
      {props.children}
    </SelectGroup>
  );
}

export function Select<Multiple extends boolean = false>(props: SelectProps<Multiple>) {
  const { t } = useMessages(selectMessages);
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
    "multiple",
    "searchable",
    "clearable",
  );
  const entries = createMemo<(Choice | ChoiceGroup)[]>((last) =>
    keepEqual(last, groupChoices(merged.items)),
  );
  const state = (): {
    value?: string | string[] | null;
    defaultValue?: string | string[] | null;
    name?: string;
  } => ({
    ...(merged.value === undefined
      ? { defaultValue: merged.defaultValue ?? (merged.multiple ? [] : null) }
      : { value: merged.value }),
    ...(merged.name === undefined ? {} : { name: merged.name }),
  });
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
      {(control) => {
        const trigger = () => (
          <SelectTrigger
            {...rest}
            id={control.id}
            aria-labelledby={control["aria-labelledby"]}
            aria-describedby={control["aria-describedby"]}
            aria-invalid={control["aria-invalid"]}
            class="culmen-select"
            data-size={merged.size}
          >
            <SelectValue
              class="culmen-select__value"
              maxLabels={2}
              getMoreLabel={(count) => t("select.more", { count })}
            />
          </SelectTrigger>
        );
        const options = () => <ChoiceList entries={entries()} option={Option} group={Group} />;
        return (
          <UiSelect<string, boolean>
            {...state()}
            presentation="auto"
            multiple={merged.multiple ?? false}
            items={entries()}
            filter={choiceScore}
            placeholder={merged.placeholder ?? ""}
            required={merged.required}
            disabled={merged.disabled}
            onValueChange={(value: string | string[] | null, details: ChangeDetails) =>
              merged.onValueChange?.(value as SelectValueOf<Multiple>, attributeChange(details))
            }
          >
            <Show when={merged.clearable} fallback={trigger()}>
              <div class="culmen-select__control" data-size={merged.size}>
                {trigger()}
                <SelectClear class="culmen-select__clear" aria-label={t("select.clear")} />
              </div>
            </Show>
            <SelectContent class="culmen-select__content">
              <Show when={merged.searchable} fallback={options()}>
                <SelectInput
                  class="culmen-select__search"
                  aria-label={t("select.search")}
                  placeholder={t("select.search")}
                />
                <SelectList class="culmen-select__list">
                  {(list) => (
                    <ChoiceList
                      entries={list.items as (Choice | ChoiceGroup)[]}
                      option={Option}
                      group={Group}
                    />
                  )}
                </SelectList>
                <SelectEmpty class="culmen-select__empty">{t("select.empty")}</SelectEmpty>
              </Show>
            </SelectContent>
          </UiSelect>
        );
      }}
    </Field>
  );
}
