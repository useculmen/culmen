"use client";

import type { ExportFormat, ExportRequest } from "@culmen/core/engines/export";
import { AnchoredMenu, type AnchoredMenuProps } from "./menu/anchored-menu.tsx";
import { Group, GroupLabel, Item } from "./menu/menu.tsx";

interface FormatChoice {
  format: ExportFormat;
  label: string;
}

type Choose = (format: ExportFormat, rows: ExportRequest["rows"], event: Event) => void;

export interface ExportMenuProps extends Pick<AnchoredMenuProps, "anchor" | "focus" | "onClose"> {
  label: string;
  allRows: string;
  selectedRows: string | null;
  formats: readonly FormatChoice[];
  onChoose: Choose;
}

function RowsGroup({
  rows,
  label,
  formats,
  onChoose,
}: {
  rows: ExportRequest["rows"];
  label: string;
  formats: readonly FormatChoice[];
  onChoose: Choose;
}) {
  return (
    <Group>
      <GroupLabel>{label}</GroupLabel>
      {formats.map((entry) => (
        <Item key={entry.format} onSelect={(event) => onChoose(entry.format, rows, event)}>
          {entry.label}
        </Item>
      ))}
    </Group>
  );
}

export function ExportMenu({
  label,
  allRows,
  selectedRows,
  formats,
  onChoose,
  ...rest
}: ExportMenuProps) {
  return (
    <AnchoredMenu {...rest} align="end" aria-label={label}>
      <RowsGroup rows="all" label={allRows} formats={formats} onChoose={onChoose} />
      {selectedRows !== null && (
        <RowsGroup rows="selected" label={selectedRows} formats={formats} onChoose={onChoose} />
      )}
    </AnchoredMenu>
  );
}
