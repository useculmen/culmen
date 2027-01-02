"use client";

import type { ChangeDetails } from "@culmen/core";
import { changeFrom, isComposingKey } from "@culmen/core/controls";
import {
  filterFieldOperators,
  filterFieldOptions,
  filterFieldType,
  filterText,
  isFilledFilter,
  operatorText,
  withOperator,
  type FilterField,
  type FilterOperator,
  type GridFilter,
} from "@culmen/core/filter";
import { addIcon, closeIcon } from "@culmen/icons";
import { useRef, useState } from "react";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { Popover } from "../popover/index.ts";
import { TextField } from "../text-field/text-field.tsx";
import { messages } from "./messages.ts";

const inputsFor = (operator: FilterOperator) => {
  if (operator === "between") return ["from", "to"] as const;
  return operator === "empty" || operator === "not-empty" ? [] : (["value"] as const);
};

interface ValueFieldProps {
  label: string;
  type: "text" | "number" | "date";
  value: string;
  onValueChange: (value: string, details: ChangeDetails) => void;
  onEnter: () => void;
}

function ValueField({ label, type, value, onValueChange, onEnter }: ValueFieldProps) {
  const [opened] = useState(value);
  return (
    <TextField
      label={label}
      size="sm"
      type={type}
      step="any"
      defaultValue={opened}
      onValueChange={onValueChange}
      onKeyDown={(event) => {
        if (event.key !== "Enter" || isComposingKey(event.nativeEvent)) return;
        event.preventDefault();
        onEnter();
      }}
    />
  );
}

interface EditorProps {
  field: FilterField;
  filter: GridFilter;
  onEdit: (next: GridFilter, details: ChangeDetails) => void;
  onClose: () => void;
}

function Editor({ field, filter, onEdit, onClose }: EditorProps) {
  const { t } = useMessages(messages);
  const type = filterFieldType(field);
  const operators = filterFieldOperators(field);
  const inputs = inputsFor(filter.operator);
  const choose = (value: string, chosen: boolean, details: ChangeDetails) => {
    const values = filter.values.filter((entry) => entry !== value);
    onEdit({ ...filter, values: chosen ? [...values, value] : values }, details);
  };
  const write = (at: number, value: string, details: ChangeDetails) =>
    onEdit(
      {
        ...filter,
        values: inputs.map((_, index) => (index === at ? value : (filter.values[index] ?? ""))),
      },
      details,
    );
  return (
    <>
      {operators.length > 1 && (
        <NativeSelect
          label={t("filterBar.condition")}
          size="sm"
          value={filter.operator}
          items={operators.map((operator) => ({
            value: operator,
            label: operatorText(operator, type, t),
          }))}
          onValueChange={(operator, details) =>
            onEdit(withOperator(filter, operator as FilterOperator, field), details)
          }
        />
      )}
      {type !== "choice" &&
        inputs.map((name, at) => (
          <ValueField
            key={name}
            label={t(`filterBar.${name}`)}
            type={type}
            value={filter.values[at] ?? ""}
            onValueChange={(value, details) => write(at, value, details)}
            onEnter={onClose}
          />
        ))}
      {type === "choice" && inputs.length > 0 && (
        <div className="culmen-filter-bar__options" role="group" aria-label={field.label}>
          {filterFieldOptions(field).map(({ value, label }) => (
            <Checkbox
              key={value}
              checked={filter.values.includes(value)}
              onCheckedChange={(chosen, details) => choose(value, chosen, details)}
            >
              {label}
            </Checkbox>
          ))}
        </div>
      )}
    </>
  );
}

export interface FieldFilterProps {
  field: FilterField;
  filter: GridFilter | undefined;
  onChange: (key: string, next: GridFilter | null, details: ChangeDetails) => void;
}

export function FieldFilter({ field, filter, onChange }: FieldFilterProps) {
  const { locale, t } = useMessages(messages);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<GridFilter | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const current = draft ??
    filter ?? { key: field.key, operator: filterFieldOperators(field)[0], values: [] };

  const edit = (next: GridFilter, details: ChangeDetails) => {
    if (isFilledFilter(next)) onChange(field.key, next, details);
    else if (filter) onChange(field.key, null, details);
    if (!details.canceled) setDraft(next);
  };
  const close = () => {
    setOpen(false);
    setDraft(null);
  };
  const toggleOpen = (next: boolean, event: Event | undefined) => {
    if (!next) {
      close();
      return;
    }
    setOpen(true);
    if (!filter && isFilledFilter(current))
      onChange(field.key, current, changeFrom("trigger-press", event));
  };

  return (
    <li className="culmen-filter-bar__item" data-active={filter ? "" : undefined}>
      <Popover.Root open={open} onOpenChange={(next, details) => toggleOpen(next, details.event)}>
        <Popover.Trigger
          ref={trigger}
          className="culmen-filter-bar__trigger"
          variant="outline"
          size="sm"
        >
          {!filter && <Icon icon={addIcon} size="sm" decorative />}
          <span className="culmen-filter-bar__text">
            {filter ? filterText(filter, field, t, locale) : field.label}
          </span>
        </Popover.Trigger>
        <Popover.Content className="culmen-filter-bar__editor" align="start">
          <Popover.Title>{field.label}</Popover.Title>
          <Editor field={field} filter={current} onEdit={edit} onClose={close} />
        </Popover.Content>
      </Popover.Root>
      {filter && (
        <IconButton
          className="culmen-filter-bar__remove"
          icon={closeIcon}
          variant="outline"
          size="sm"
          aria-label={t("filterBar.remove", { field: field.label })}
          onClick={({ nativeEvent }) => {
            const details = changeFrom("remove-press", nativeEvent);
            onChange(field.key, null, details);
            if (!details.canceled) trigger.current?.focus();
          }}
        />
      )}
    </li>
  );
}
