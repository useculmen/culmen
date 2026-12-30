import type { DataTableSort } from "../../data-table.ts";
import { matchesFilters } from "../../filter.ts";
import type { GridGroup, GridOrder, GridPage, GridQuery, GridRow, RowLocation } from "./source.ts";
import { compareValues, isMissing } from "./value-order.ts";

export interface RowQueries<T> {
  query: (query: GridQuery, signal?: AbortSignal) => GridPage<T>;
  get: (ids: readonly string[], signal?: AbortSignal) => readonly GridRow<T>[];
  locate: (
    ids: readonly string[],
    order: GridOrder,
    signal?: AbortSignal,
  ) => readonly RowLocation[];
  followRows: () => void;
}

interface Found {
  ids: readonly string[];
  groups?: readonly GridGroup[];
}

type Members = { keys: Map<string, string>; values: Map<string, unknown> } | undefined;

const orderKeys = ["filters", "sorts", "groupBy", "collapsedGroups"] as const;

export function queryRows<T extends object>(
  rows: ReadonlyMap<string, GridRow<T>>,
  getValue: (row: T, key: string) => unknown,
): RowQueries<T> {
  const bySorts = (sorts: readonly DataTableSort[]) => (a: GridRow<T>, b: GridRow<T>) => {
    for (const { key, direction } of sorts) {
      const left = getValue(a.data, key);
      const right = getValue(b.data, key);
      const missing = Number(isMissing(left)) - Number(isMissing(right));
      if (missing !== 0) return missing;
      const order = isMissing(left) ? 0 : compareValues(left, right);
      if (order !== 0) return direction === "descending" ? -order : order;
    }
    return 0;
  };

  const groupsBy =
    (key: string) =>
    ({ data }: GridRow<T>) =>
      String(getValue(data, key) ?? "");

  const matching = ({ data }: GridRow<T>, filters: GridOrder["filters"]) =>
    matchesFilters((key) => getValue(data, key), filters);

  const membersOf = (found: readonly GridRow<T>[], { groupBy }: GridOrder) => {
    const keys = new Map<string, string>();
    const values = new Map<string, unknown>();
    if (!groupBy) return undefined;
    for (const row of found) {
      const key = groupsBy(groupBy)(row);
      keys.set(row.id, key);
      if (!values.has(key)) values.set(key, getValue(row.data, groupBy));
    }
    return { keys, values };
  };

  const arrange = (sorted: readonly string[], members: Members, order: GridOrder): Found => {
    if (!members) return { ids: sorted };
    const collapsed = new Set(order.collapsedGroups);
    const groups = new Map([...members.values.keys()].map((key): [string, string[]] => [key, []]));
    for (const id of sorted) groups.get(members.keys.get(id)!)!.push(id);
    const shown = [...groups].filter(([, ids]) => ids.length > 0);
    return {
      ids: shown.flatMap(([key, ids]) => (collapsed.has(key) ? [] : ids)),
      groups: shown.map(([key, ids]) => ({
        key,
        value: members.values.get(key),
        count: ids.length,
      })),
    };
  };

  let last:
    | {
        order: GridOrder;
        known: ReadonlySet<string>;
        sorted: readonly string[];
        members: Members;
        found: Found;
      }
    | undefined;

  const find = (order: GridOrder) => {
    const found = [...rows.values()].filter((row) => matching(row, order.filters));
    const { sorts } = order;
    const sorted = (sorts.length === 0 ? found : found.toSorted(bySorts(sorts))).map(
      ({ id }) => id,
    );
    const members = membersOf(found, order);
    return {
      order,
      known: new Set(rows.keys()),
      sorted,
      members,
      found: arrange(sorted, members, order),
    };
  };

  const findOnce = (order: GridOrder) => {
    if (!last || orderKeys.some((key) => last!.order[key] !== order[key])) last = find(order);
    return last.found;
  };

  const placeIn = (sorted: readonly string[], row: GridRow<T>, { sorts }: GridOrder) => {
    const compare = bySorts(sorts);
    let low = 0;
    let high = sorted.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (compare(row, rows.get(sorted[middle]!)!) < 0) high = middle;
      else low = middle + 1;
    }
    return low;
  };

  const followRows = () => {
    if (!last) return;
    const { order, known, members } = last;
    const kept = last.sorted.filter((id) => rows.has(id));
    const added = [...rows.values()].filter(
      (row) => !known.has(row.id) && matching(row, order.filters),
    );
    const shown = new Set([...kept, ...added.map(({ id }) => id)]);
    const addedPlaces = Map.groupBy(added.toSorted(bySorts(order.sorts)), (row) =>
      placeIn(kept, row, order),
    );
    const sorted =
      order.sorts.length === 0
        ? [...rows.keys()].filter((id) => shown.has(id))
        : [...kept, undefined].flatMap((id, at) => [
            ...(addedPlaces.get(at) ?? []).map((row) => row.id),
            ...(id === undefined ? [] : [id]),
          ]);
    const more = membersOf(added, order);
    const next = members &&
      more && {
        keys: new Map([...members.keys, ...more.keys]),
        values: new Map([...members.values, ...more.values]),
      };
    last = {
      order,
      known: new Set(rows.keys()),
      sorted,
      members: next,
      found: arrange(sorted, next, order),
    };
  };

  return {
    query: ({ offset, limit, ...order }) => {
      const { ids, groups } = findOnce(order);
      return {
        rows: ids.slice(offset, offset + limit).map((id) => rows.get(id)!),
        total: ids.length,
        ...(groups && { groups }),
      };
    },
    get: (ids) => ids.flatMap((id) => rows.get(id) ?? []),
    locate: (wanted, order) => {
      const asked = new Set(wanted);
      const places = new Map<string, number>();
      for (const [index, id] of findOnce(order).ids.entries())
        if (asked.has(id)) places.set(id, index);
      return wanted.map((id) => {
        const index = places.get(id);
        if (index !== undefined) return { index };
        const row = rows.get(id);
        return row && order.groupBy && matching(row, order.filters)
          ? { closedIn: [groupsBy(order.groupBy)(row)] }
          : null;
      });
    },
    followRows,
  };
}
