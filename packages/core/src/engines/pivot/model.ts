import type { DataTableSort } from "../../data-table.ts";
import type { GridFilter } from "../../filter.ts";
import type { GridPage, GridQuery, GridRow, RowSource } from "../grid/source.ts";
import {
  arrangePivot,
  groupId,
  linesOf,
  openGroups,
  type PivotGroup,
  type PivotLine,
  type PivotTable,
  type PivotTranslate,
} from "./arrange.ts";
import type { PivotField } from "./layout.ts";
import { runInSlices } from "./slices.ts";
import type { PivotCell, PivotLayout, PivotSource } from "./source.ts";

export interface PivotSettings {
  source: PivotSource;
  fields: readonly PivotField[];
  layout: PivotLayout;
  filters: readonly GridFilter[];
  sort: DataTableSort | null;
  locale: string | undefined;
}

type Settled<R> = R | Promise<R>;

const after = <A, B>(answer: Settled<A>, next: (answer: A) => Settled<B>): Settled<B> =>
  answer instanceof Promise ? answer.then(next) : next(answer);

const sameData = (a: PivotSettings, b: PivotSettings) =>
  a.source === b.source &&
  JSON.stringify([a.layout, a.filters]) === JSON.stringify([b.layout, b.filters]);

const sameOrder = (a: PivotSettings, b: PivotSettings) =>
  a.fields === b.fields &&
  a.locale === b.locale &&
  a.sort?.key === b.sort?.key &&
  a.sort?.direction === b.sort?.direction;

const emptyRows: PivotGroup = { path: [], groups: [], cells: new Map() };

export function createPivot(given: PivotSettings, t: PivotTranslate) {
  let settings = given;
  let cells: Settled<readonly PivotCell[]> | undefined;
  let answer: Settled<PivotTable> | undefined;
  let work = new AbortController();
  let shown: PivotTable = arrangeNow([]);
  let lines: { rows: PivotGroup; collapsed: unknown; found: readonly PivotGroup[] } = {
    rows: emptyRows,
    collapsed: undefined,
    found: [],
  };
  let unsubscribe: (() => void) | undefined;
  let isConnected = false;
  const watchers = new Set<() => void>();
  const readers = new Set<(ids: readonly string[]) => void>();

  function arrangeNow(from: readonly PivotCell[]) {
    const steps = arrangePivot(
      from,
      { ...settings, layout: { ...settings.layout, measures: [] } },
      t,
    );
    let step = steps.next();
    while (!step.done) step = steps.next();
    return step.value;
  }

  const restart = (isStale: boolean) => {
    work.abort();
    work = new AbortController();
    answer = undefined;
    if (isStale || cells instanceof Promise) cells = undefined;
    for (const read of readers) read([]);
  };

  const listen = () => {
    unsubscribe?.();
    unsubscribe = settings.source.subscribe?.(() => restart(true));
  };

  const ask = (): Settled<PivotTable> => {
    const { signal } = work;
    const { source, layout, filters } = settings;
    const order = settings;
    cells ??= after(source.query({ ...layout, filters }, signal), (found) => {
      if (!signal.aborted) cells = found;
      return found;
    });
    return after(
      after(cells, (found) => {
        signal.throwIfAborted();
        return runInSlices(arrangePivot(found, order, t), signal);
      }),
      (table) => {
        signal.throwIfAborted();
        answer = table;
        shown = table;
        for (const watch of watchers) watch();
        return table;
      },
    );
  };

  const table = (): Settled<PivotTable> => {
    if (answer) return answer;
    const asked = ask();
    if (asked instanceof Promise) {
      answer = asked;
      asked.catch(() => {
        if (answer !== asked) return;
        answer = undefined;
        cells = undefined;
      });
    }
    return asked;
  };

  const linesFor = (rows: PivotGroup, collapsed: readonly string[] = []) => {
    if (lines.rows !== rows || lines.collapsed !== collapsed)
      lines = { rows, collapsed, found: linesOf(rows, collapsed) };
    return lines.found;
  };

  const page = (
    { rows, labelOf }: PivotTable,
    { offset, limit, collapsedGroups }: GridQuery,
  ): GridPage<PivotLine> => {
    const found = linesFor(rows, collapsedGroups);
    const collapsed = new Set(collapsedGroups);
    return {
      total: found.length,
      rows: found.slice(offset, offset + limit).map((group): GridRow<PivotLine> => {
        const id = groupId(group);
        const isTotal = group.path.length === 0;
        return {
          id,
          version: "0",
          data: { group, label: labelOf(group) },
          outline: {
            ...(settings.layout.rows.length > 1 && { level: Math.max(1, group.path.length) }),
            ...(isTotal && { isTotal }),
            ...(!isTotal && group.groups.length > 0 && { isOpen: !collapsed.has(id) }),
          },
        };
      }),
    };
  };

  const rows: RowSource<PivotLine> = {
    query: (query) => after(table(), (found) => page(found, query)),
    subscribe: (read) => {
      readers.add(read);
      return () => {
        readers.delete(read);
      };
    },
  };

  return {
    rows,
    table: () => shown,
    openGroups: () => openGroups(shown.rows),
    subscribe: (watch: () => void) => {
      watchers.add(watch);
      return () => {
        watchers.delete(watch);
      };
    },
    connect: () => {
      isConnected = true;
      listen();
      return () => {
        isConnected = false;
        unsubscribe?.();
        work.abort();
        work = new AbortController();
        answer = undefined;
        cells = undefined;
      };
    },
    update: (next: PivotSettings) => {
      const last = settings;
      settings = next;
      if (isConnected && last.source !== next.source) listen();
      const isStale = !sameData(last, next);
      if (isStale || !sameOrder(last, next)) restart(isStale);
    },
  };
}

export type Pivot = ReturnType<typeof createPivot>;
