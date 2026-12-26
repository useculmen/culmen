import type { DataTableSort } from "../../data-table.ts";
import { isFilledFilter, type FilterRule, type GridFilter } from "../../filter.ts";
import { keepEqual } from "../../keep-equal.ts";
import { sameValue } from "../../same-value.ts";

export interface RecordArrangement {
  filters: readonly GridFilter[];
  sorts: readonly DataTableSort[];
  groupBy: string | null;
  hiddenColumns: readonly string[];
  columnOrder: readonly string[];
  columnWidths: Readonly<Record<string, number>>;
  pageSize: number;
}

export interface RecordView extends RecordArrangement {
  view: string | null;
  query: string;
  page: number;
}

export interface SavedRecordView extends Partial<RecordArrangement> {
  id: string;
  label: string;
}

const plain: RecordArrangement = {
  filters: [],
  sorts: [],
  groupBy: null,
  hiddenColumns: [],
  columnOrder: [],
  columnWidths: {},
  pageSize: 10,
};

export const arrangementKeys = Object.keys(plain) as (keyof RecordArrangement)[];

const arrangementIn = <V extends Partial<RecordArrangement>>(view: V) =>
  Object.fromEntries(
    arrangementKeys.flatMap((key) => (view[key] === undefined ? [] : [[key, view[key]]])),
  ) as V extends RecordArrangement ? RecordArrangement : Partial<RecordArrangement>;

export const recordView = (
  views: readonly SavedRecordView[],
  id?: string | null,
  base: Partial<RecordArrangement> = {},
): RecordView => {
  const saved = id === null ? undefined : (views.find((view) => view.id === id) ?? views[0]);
  return {
    ...plain,
    ...arrangementIn(base),
    ...(saved && arrangementIn(saved)),
    view: saved?.id ?? null,
    query: "",
    page: 1,
  };
};

export const filledFilters = (filters: readonly GridFilter[]): readonly GridFilter[] =>
  filters.every(isFilledFilter) ? filters : filters.filter(isFilledFilter);

const inAnyOrder = (items: readonly string[]) => [...new Set(items)].toSorted();

const meaningOf = (view: RecordView, key: keyof RecordView): unknown => {
  if (key === "query") return view.query.trim();
  if (key === "hiddenColumns") return inAnyOrder(view.hiddenColumns);
  if (key !== "filters") return view[key];
  return inAnyOrder(
    filledFilters(view.filters).map(({ key: field, operator, values }) =>
      JSON.stringify([field, operator, operator === "between" ? values : inAnyOrder(values)]),
    ),
  );
};

export const isSameIn = (key: keyof RecordView, a: RecordView, b: RecordView): boolean =>
  sameValue(meaningOf(a, key), meaningOf(b, key));

export const resetRecordView = (
  view: RecordView,
  views: readonly SavedRecordView[],
  base?: Partial<RecordArrangement>,
): RecordView => ({ ...recordView(views, view.view, base), query: view.query });

const rowKeys = ["query", "filters", "sorts", "groupBy", "pageSize"] as const;

export const changeRecordView = (view: RecordView, patch: Partial<RecordView>): RecordView => {
  const next = keepEqual(view, { ...view, ...patch });
  const hasOtherRows = rowKeys.some((key) => !isSameIn(key, view, next));
  return hasOtherRows && next.page !== 1 ? { ...next, page: 1 } : next;
};

export const isRecordViewChanged = (
  view: RecordView,
  views: readonly SavedRecordView[],
  base?: Partial<RecordArrangement>,
): boolean => {
  const saved = recordView(views, view.view, base);
  return arrangementKeys.some((key) => !isSameIn(key, view, saved));
};

export const saveRecordView = (
  views: readonly SavedRecordView[],
  view: RecordView,
): SavedRecordView[] =>
  views.map((saved) =>
    saved.id === view.view
      ? { ...saved, ...arrangementIn(view), filters: filledFilters(view.filters) }
      : saved,
  );

export const recordFilters = (
  { query, filters }: Pick<RecordView, "query" | "filters">,
  searchKeys: readonly string[],
): readonly FilterRule[] => {
  const filled = filledFilters(filters);
  const text = query.trim();
  if (text === "" || searchKeys.length === 0) return filled;
  const rules = searchKeys.map((key): GridFilter => ({
    key,
    operator: "contains",
    values: [text],
  }));
  return [...filled, { match: "any", rules }];
};

export const recordEmpty = (
  { query, filters }: Pick<RecordView, "query" | "filters">,
  total: number | null,
): "nothing-yet" | "no-match" | null => {
  if (total !== 0) return null;
  return query.trim() === "" && filledFilters(filters).length === 0 ? "nothing-yet" : "no-match";
};
