"use client";

import {
  choiceScore,
  attributeChange,
  groupChoices,
  selectMessages,
  type ChangeDetails,
  type Choice,
  type ChoiceGroup,
} from "@culmen/core";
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
} from "@ui-sdk/react/select";
import { useMemo, type ReactNode } from "react";
import { ChoiceList } from "../choice-list.tsx";
import { Field } from "../field/field.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { SelectProps, SelectValueOf } from "./types.ts";

function Option({ item }: { item: Choice }) {
  return (
    <SelectItem
      className="culmen-select__item"
      value={item.value}
      label={item.label}
      disabled={item.disabled ?? false}
    >
      {item.label}
    </SelectItem>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <SelectGroup className="culmen-select__group">
      <SelectGroupLabel className="culmen-select__group-label">{label}</SelectGroupLabel>
      {children}
    </SelectGroup>
  );
}

export function Select<Multiple extends boolean = false>({
  size = "md",
  required = false,
  disabled = false,
  invalid = false,
  label,
  description,
  error,
  className,
  items,
  placeholder = "",
  name,
  value,
  defaultValue,
  onValueChange,
  multiple,
  searchable = false,
  clearable = false,
  ...rest
}: SelectProps<Multiple>) {
  const { t } = useMessages(selectMessages);
  const entries = useMemo(() => groupChoices(items), [items]);
  const state: { value?: string | string[] | null; defaultValue?: string | string[] | null } =
    value === undefined ? { defaultValue: defaultValue ?? (multiple ? [] : null) } : { value };
  const options = <ChoiceList entries={entries} option={Option} group={Group} />;
  return (
    <Field
      className={className}
      control={rest}
      label={label}
      description={description}
      error={error}
      required={required}
      disabled={disabled}
      invalid={invalid}
    >
      {({ required: _required, disabled: _disabled, ...control }) => {
        const trigger = (
          <SelectTrigger {...rest} {...control} className="culmen-select" data-size={size}>
            <SelectValue
              className="culmen-select__value"
              maxLabels={2}
              getMoreLabel={(count) => t("select.more", { count })}
            />
          </SelectTrigger>
        );
        return (
          <UiSelect<string, boolean>
            presentation="auto"
            {...state}
            {...(name === undefined ? {} : { name })}
            multiple={multiple ?? false}
            items={entries}
            filter={choiceScore}
            placeholder={placeholder}
            required={required}
            disabled={disabled}
            onValueChange={(next: string | string[] | null, details: ChangeDetails) =>
              onValueChange?.(next as SelectValueOf<Multiple>, attributeChange(details))
            }
          >
            {clearable ? (
              <div className="culmen-select__control" data-size={size}>
                {trigger}
                <SelectClear className="culmen-select__clear" aria-label={t("select.clear")} />
              </div>
            ) : (
              trigger
            )}
            <SelectContent className="culmen-select__content">
              {searchable ? (
                <>
                  <SelectInput
                    className="culmen-select__search"
                    aria-label={t("select.search")}
                    placeholder={t("select.search")}
                  />
                  <SelectList className="culmen-select__list">
                    {(list) => (
                      <ChoiceList
                        entries={list.items as (Choice | ChoiceGroup)[]}
                        option={Option}
                        group={Group}
                      />
                    )}
                  </SelectList>
                  <SelectEmpty className="culmen-select__empty">{t("select.empty")}</SelectEmpty>
                </>
              ) : (
                options
              )}
            </SelectContent>
          </UiSelect>
        );
      }}
    </Field>
  );
}
