import { type FilterField, type GridFilter } from "@culmen/core/filter";
import { gridViewText, type GridView } from "@culmen/core/engines/grid";
import type { AppState } from "@culmen/core/engines/bridge";
import { urlFilters, urlSort, urlText, type UrlCodec } from "@culmen/core/url-state";
import { createUrlState } from "@culmen/solid/url-state";
import { createMemo } from "solid-js";
import { columns } from "./columns.tsx";
import { dayFromToday, deliveries, packers, statuses } from "./sample.ts";

export interface Arrangement extends Pick<GridView, "sorts" | "groupBy"> {
  filters: readonly GridFilter[];
}

export interface Shown extends Arrangement {
  view: string;
}

export const filterFields: FilterField[] = [
  { key: "status", label: "Status", options: statuses },
  { key: "shipBy", label: "Ship by", type: "date" },
  { key: "delivery", label: "Delivery", options: deliveries },
  { key: "packer", label: "Packer", options: packers },
];

export const groupings = [
  { value: "", label: "No groups" },
  { value: "status", label: "Group by status" },
  { value: "delivery", label: "Group by delivery" },
  { value: "packer", label: "Group by packer" },
];

const unshipped: GridFilter = { key: "status", operator: "is", values: ["To pack", "Packed"] };

export const savedViews: (Shown & { label: string })[] = [
  {
    view: "all",
    label: "All orders",
    filters: [],
    sorts: [{ key: "id", direction: "descending" }],
    groupBy: null,
  },
  {
    view: "to-ship",
    label: "To ship",
    filters: [unshipped],
    sorts: [{ key: "shipBy", direction: "ascending" }],
    groupBy: null,
  },
  {
    view: "late",
    label: "Late",
    filters: [unshipped, { key: "shipBy", operator: "at-most", values: [dayFromToday(-1)] }],
    sorts: [{ key: "shipBy", direction: "ascending" }],
    groupBy: null,
  },
];

const unlessSaved = <T>(codec: UrlCodec<T>): UrlCodec<T | undefined> => ({
  parse: (raw) => (raw === null ? undefined : codec.parse(raw)),
  serialize: (value) => (value === undefined ? null : (codec.serialize(value) ?? "")),
});

export const viewNamed = (name: string | null) =>
  savedViews.find(({ view }) => view === name) ?? savedViews[0]!;

export const createView = () => {
  const [name, setName] = createUrlState("view", urlText("all"));
  const [filters, setFilters] = createUrlState("filter", unlessSaved(urlFilters));
  const [sort, setSort] = createUrlState("sort", unlessSaved(urlSort));
  const [group, setGroup] = createUrlState("group", unlessSaved(urlText()));

  const saved = createMemo(() => viewNamed(name()));
  const shown = createMemo((): Shown => {
    const sorted = sort();
    return {
      view: saved().view,
      filters: filters() ?? saved().filters,
      sorts: sorted === undefined ? saved().sorts : sorted ? [sorted] : [],
      groupBy: group() === undefined ? saved().groupBy : group() || null,
    };
  });
  const reset = () => {
    setFilters(undefined);
    setSort(undefined);
    setGroup(undefined);
  };
  const open = (view: string) => {
    setName(view);
    reset();
  };

  const state: AppState<Shown> = {
    key: "view",
    label: "View",
    text: gridViewText(columns, { views: savedViews }),
    read: shown,
    write: ({ view, ...next }) => {
      open(view);
      const { filters: ruled, sorts, groupBy } = viewNamed(view);
      if (next.filters !== ruled) setFilters([...next.filters]);
      if (next.sorts !== sorts) setSort(next.sorts[0] ?? null);
      if (next.groupBy !== groupBy) setGroup(next.groupBy ?? "");
    },
  };

  return {
    shown,
    saved,
    state,
    isChanged: () => [filters(), sort(), group()].some((value) => value !== undefined),
    open,
    reset,
    setFilters,
    setSort,
    setGroup,
  };
};

export type ViewState = ReturnType<typeof createView>;
