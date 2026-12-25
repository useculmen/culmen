"use client";

import { attributeChange, groupChoices, type ChangeDetails, type Choice } from "@culmen/core";
import {
  createListboxController,
  Listbox as UiListbox,
  ListboxGroup,
  ListboxGroupLabel,
  ListboxItem,
} from "@ui-sdk/react/listbox";
import { useId, useMemo, useState, type ReactNode } from "react";
import { ChoiceList } from "../choice-list.tsx";
import { classes } from "../classes.ts";
import { present } from "../present.ts";
import type { ListboxProps, ListboxValue } from "./types.ts";

function Option({ item }: { item: Choice }) {
  return (
    <ListboxItem
      className="culmen-listbox__item"
      value={item.value}
      label={item.label}
      disabled={item.disabled ?? false}
    >
      {item.label}
    </ListboxItem>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ListboxGroup className="culmen-listbox__group">
      <ListboxGroupLabel className="culmen-listbox__group-label">{label}</ListboxGroupLabel>
      {children}
    </ListboxGroup>
  );
}

export function Listbox<Multiple extends boolean = false>({
  required = false,
  disabled = false,
  invalid = false,
  label,
  description,
  error,
  className,
  items,
  multiple,
  value,
  defaultValue,
  onValueChange,
  ...rest
}: ListboxProps<Multiple>) {
  const id = useId();
  const [controller] = useState(createListboxController<string, boolean>);
  const entries = useMemo(() => groupChoices(items), [items]);
  const descriptionId = present(description) ? `${id}-description` : undefined;
  const errorId = present(error) ? `${id}-error` : undefined;
  const state: { value?: string | string[] | null; defaultValue?: string | string[] | null } =
    value === undefined ? { defaultValue: defaultValue ?? (multiple ? [] : null) } : { value };
  return (
    <div
      className={classes("culmen-field", className)}
      data-required={required ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      data-invalid={invalid ? "" : undefined}
    >
      <span
        className="culmen-field__label culmen-listbox__label"
        id={`${id}-label`}
        onClick={() => controller.focus()}
      >
        {label}
      </span>
      <UiListbox<string, boolean>
        {...rest}
        {...state}
        controller={controller}
        className="culmen-listbox"
        aria-labelledby={`${id}-label`}
        aria-describedby={classes(descriptionId, errorId, rest["aria-describedby"]) || undefined}
        aria-invalid={invalid ? "true" : undefined}
        multiple={multiple ?? false}
        required={required}
        disabled={disabled}
        onValueChange={(next: string | string[] | null, details: ChangeDetails) =>
          onValueChange?.(next as ListboxValue<Multiple>, attributeChange(details))
        }
      >
        <ChoiceList entries={entries} option={Option} group={Group} />
      </UiListbox>
      {descriptionId && (
        <p className="culmen-field__description" id={descriptionId}>
          {description}
        </p>
      )}
      {errorId && (
        <p className="culmen-field__error" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}
