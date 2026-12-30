import type { DataTableSort } from "../../data-table.ts";
import type { FilterRule } from "../../filter.ts";
import type { Actor } from "../runs/events.ts";

export interface GridQuery {
  filters: readonly FilterRule[];
  sorts: readonly DataTableSort[];
  offset: number;
  limit: number;
  groupBy?: string | null;
  collapsedGroups?: readonly string[];
}

export interface GridGroup {
  key: string;
  value?: unknown;
  count: number | null;
}

export interface GridOutline {
  level?: number;
  isOpen?: boolean;
  isTotal?: boolean;
}

export interface GridRow<T> {
  id: string;
  version: string;
  data: T;
  outline?: GridOutline;
}

export interface GridPage<T> {
  rows: readonly GridRow<T>[];
  total: number;
  groups?: readonly GridGroup[];
}

export interface CellEdit {
  rowId: string;
  key: string;
  value: unknown;
  version: string;
  by?: Actor;
}

export type EditResult =
  | { status: "saved"; version: string; from?: string }
  | { status: "conflict"; current: unknown; version: string }
  | { status: "rejected"; message: string };

export type GridOrder = Omit<GridQuery, "offset" | "limit">;

export type RowLocation = { index: number } | { closedIn: readonly string[] } | null;

export interface RowSource<T> {
  query: (query: GridQuery, signal: AbortSignal) => Promise<GridPage<T>> | GridPage<T>;
  get?: (
    ids: readonly string[],
    signal: AbortSignal,
  ) => Promise<readonly GridRow<T>[]> | readonly GridRow<T>[];
  locate?: (
    ids: readonly string[],
    order: GridOrder,
    signal: AbortSignal,
  ) => Promise<readonly RowLocation[]> | readonly RowLocation[];
  subscribe?: (onChange: (ids: readonly string[]) => void) => () => void;
  commit?: (edits: readonly CellEdit[]) => Promise<readonly EditResult[]>;
}
