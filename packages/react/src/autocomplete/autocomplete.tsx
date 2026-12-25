"use client";

import {
  attributeChange,
  autocompleteMessages,
  groupChoices,
  type Choice,
  type Choices,
} from "@culmen/core";
import { useAsyncOptions } from "@ui-sdk/react/async-options";
import {
  Autocomplete as UiAutocomplete,
  AutocompleteContent,
  AutocompleteEmpty,
  AutocompleteGroup,
  AutocompleteGroupLabel,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteItemText,
  AutocompleteList,
} from "@ui-sdk/react/autocomplete";
import { useMemo, useRef, type ReactNode } from "react";
import { ChoiceList } from "../choice-list.tsx";
import { defined } from "../defined.ts";
import { Field } from "../field/field.tsx";
import { useMessages } from "../locale/locale.tsx";
import { mergeRefs } from "../refs.ts";
import type { AutocompleteProps } from "./types.ts";

const none: Choices = [];

function Suggestion({ item }: { item: Choice }) {
  return (
    <AutocompleteItem
      className="culmen-combobox__item"
      value={item.value}
      label={item.label}
      keywords={item.keywords ?? []}
      disabled={item.disabled ?? false}
    >
      <AutocompleteItemText className="culmen-autocomplete__text">
        {item.label}
      </AutocompleteItemText>
    </AutocompleteItem>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <AutocompleteGroup className="culmen-combobox__group">
      <AutocompleteGroupLabel className="culmen-combobox__group-label">
        {label}
      </AutocompleteGroupLabel>
      {children}
    </AutocompleteGroup>
  );
}

export function Autocomplete({
  size = "md",
  required = false,
  disabled = false,
  invalid = false,
  label,
  description,
  error,
  className,
  items = none,
  name,
  value,
  defaultValue,
  onValueChange,
  search,
  empty,
  ref,
  ...rest
}: AutocompleteProps) {
  const { t } = useMessages(autocompleteMessages);
  const input = useRef<HTMLInputElement>(null);
  const attach = useMemo(() => mergeRefs(input, ref), [ref]);
  const found = useAsyncOptions(
    async (text: string, { signal }: { signal: AbortSignal }) => [
      ...((await search?.(text, { signal })) ?? none),
    ],
    { minLength: 1 },
  );
  const isSearching = search !== undefined && found.query.trim() !== "";
  const status = isSearching ? found.status : "idle";
  const offered = isSearching ? found.items : items;
  const entries = useMemo(
    () => (status === "error" ? [] : groupChoices(offered)),
    [status, offered],
  );
  const state = value === undefined ? { defaultValue: defaultValue ?? "" } : { value };
  const message = (isEmpty: boolean) => {
    if (status === "loading") return t("autocomplete.loading");
    if (status === "error") return t("autocomplete.error");
    if (search && !isSearching) return null;
    return isEmpty ? (empty ?? t("autocomplete.empty")) : null;
  };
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
      {(control) => (
        <UiAutocomplete
          {...state}
          {...defined({ name })}
          items={entries}
          filter={search ? false : "contains"}
          status={status}
          required={required}
          disabled={disabled}
          onOpenChange={(open, details) => {
            if (!open || !search || !input.current) return;
            const text = input.current.value;
            if (details.reason !== "input-change" && text !== found.query) found.setQuery(text);
            if (text.trim() === "" && items.length === 0) details.cancel();
          }}
          onValueChange={(next, details) => {
            onValueChange?.(next, attributeChange(details));
            if (search && !details.canceled) found.setQuery(next, details);
          }}
        >
          <AutocompleteInput
            {...rest}
            {...control}
            ref={attach}
            className="culmen-text-field culmen-autocomplete"
            data-size={size}
          />
          <AutocompleteContent className="culmen-combobox__content">
            <AutocompleteList>
              <ChoiceList entries={entries} option={Suggestion} group={Group} />
            </AutocompleteList>
            <AutocompleteEmpty className="culmen-combobox__empty">
              {(list) => message(list.empty)}
            </AutocompleteEmpty>
          </AutocompleteContent>
        </UiAutocomplete>
      )}
    </Field>
  );
}
