import type { DataTableColumn, DataTableSort } from "../../data-table.ts";
import type { FilterField, GridFilter } from "../../filter.ts";

export interface GridColumn<T extends object>
  extends DataTableColumn<T>, Pick<FilterField, "type" | "options"> {
  bands?: readonly string[];
  width?: number;
  minWidth?: number;
  pin?: "start" | "end";
  editable?: boolean | ((row: T) => boolean);
  format?: (value: unknown, row: T) => string;
  parse?: (text: string, row: T) => unknown;
}

export interface GridView {
  filters: readonly GridFilter[];
  sorts: readonly DataTableSort[];
  groupBy: string | null;
  collapsedGroups: readonly string[];
  hiddenColumns: readonly string[];
  columnOrder: readonly string[];
  columnWidths: Readonly<Record<string, number>>;
}
