"use client";

import { columnOptions, columnTitle, columnType, type GridColumn } from "@culmen/core/engines/grid";
import { useState, type InputEvent } from "react";

export interface CellEditorProps<T extends object> {
  column: GridColumn<T>;
  text: string;
  problem: string | undefined;
  people: string | undefined;
  onType: (text: string, incomplete: boolean) => void;
}

export function CellEditor<T extends object>({
  column,
  text,
  problem,
  people,
  onType,
}: CellEditorProps<T>) {
  const [opened] = useState(text);
  const type = columnType(column);
  const common = {
    className: "culmen-data-grid__editor",
    "aria-label": columnTitle(column),
    "aria-invalid": problem === undefined ? undefined : ("true" as const),
    "aria-describedby": problem,
    "aria-description": problem === undefined ? people : undefined,
    defaultValue: opened,
    onInput: ({ currentTarget }: InputEvent<HTMLInputElement | HTMLSelectElement>) =>
      onType(currentTarget.value, currentTarget.validity.badInput),
  };
  if (type !== "choice")
    return (
      <input
        {...common}
        type={type === "date" ? "date" : "text"}
        inputMode={type === "number" ? "decimal" : undefined}
        autoComplete="off"
      />
    );
  const options = columnOptions(column);
  return (
    <select {...common}>
      {!options.some(({ value }) => value === opened) && <option value={opened}>{opened}</option>}
      {options.map(({ value, label }) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  );
}
