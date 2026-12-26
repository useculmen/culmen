"use client";

import { announceContents, pivotTableMessages, type ChangeDetails } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import type { DataTableSort } from "@culmen/core/data-table";
import {
  createPivot,
  openGroups,
  type PivotLayout,
  type PivotSettings,
  type PivotTranslate,
} from "@culmen/core/engines/pivot";
import type { FilterRule } from "@culmen/core/filter";
import {
  memo,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type MouseEvent,
} from "react";
import { classes } from "../classes.ts";
import { DataGrid } from "../data-grid/data-grid.tsx";
import { useMessages } from "../locale/locale.tsx";
import { useSpeaker } from "../speak.ts";
import { useStableActions } from "../stable-actions.ts";
import { useKept } from "../use-kept.ts";
import { PivotFields } from "./pivot-fields.tsx";
import type { PivotTableProps } from "./types.ts";

const emptyLayout: PivotLayout = { rows: [], columns: [], measures: [] };

const noFilters: readonly FilterRule[] = [];

const noGroups: readonly string[] = [];

const Fields = memo(PivotFields);

const Grid = memo(DataGrid) as typeof DataGrid;

const announceNotice = (element: HTMLElement | null) =>
  element ? announceContents(element, () => ({ priority: "whenever" })) : undefined;

const createLivePivot = (settings: PivotSettings, given: PivotTranslate) => {
  let latest = given;
  const pivot = createPivot(settings, ((...text: Parameters<PivotTranslate>) =>
    latest(...text)) as PivotTranslate);
  return {
    pivot,
    follow: (next: PivotSettings, t: PivotTranslate) => {
      latest = t;
      pivot.update(next);
    },
  };
};

export function PivotTable({
  "aria-label": label,
  source,
  fields: givenFields,
  layout: givenLayout,
  defaultLayout = emptyLayout,
  filters: givenFilters = noFilters,
  sort: givenSort,
  defaultSort = null,
  collapsedGroups: givenCollapsed,
  defaultCollapsedGroups = noGroups,
  density = "comfortable",
  fixed = false,
  empty,
  onLayoutChange,
  onSortChange,
  onCollapsedGroupsChange,
  className,
  ...rest
}: PivotTableProps) {
  const { t, locale } = useMessages(pivotTableMessages);
  const speaker = useSpeaker<HTMLDivElement>(() => ({ level: "quiet" }));
  const [ownLayout, setOwnLayout] = useState(defaultLayout);
  const [ownSort, setOwnSort] = useState(defaultSort);
  const [ownCollapsed, setOwnCollapsed] = useState(defaultCollapsedGroups);
  const [status, setStatus] = useState("");

  const layout = useKept(givenLayout ?? ownLayout);
  const fields = useKept(givenFields);
  const filters = useKept(givenFilters);
  const sort = useKept(givenSort === undefined ? ownSort : givenSort);
  const collapsed = useKept(givenCollapsed ?? ownCollapsed);
  const settings = useMemo(
    () => ({ source, fields, layout, filters, sort, locale }),
    [source, fields, layout, filters, sort, locale],
  );
  const [{ pivot, follow }] = useState(() => createLivePivot(settings, t));
  const table = useSyncExternalStore(pivot.subscribe, pivot.table, pivot.table);
  useLayoutEffect(() => follow(settings, t), [follow, settings, t]);
  useLayoutEffect(() => pivot.connect(), [pivot]);

  const hasLevels = layout.rows.length > 1;
  const branches = useMemo(
    () => (hasLevels ? openGroups(table.rows) : noGroups),
    [hasLevels, table],
  );
  const isAllClosed = useMemo(() => {
    const closed = new Set(collapsed);
    return branches.every((id) => closed.has(id));
  }, [branches, collapsed]);

  const changeCollapsed = (keys: readonly string[], details: ChangeDetails) => {
    onCollapsedGroupsChange?.(keys, details);
    if (!details.canceled) setOwnCollapsed(keys);
  };
  const actions = useStableActions({
    changeLayout: (next: PivotLayout, details: ChangeDetails) => {
      onLayoutChange?.(next, details);
      if (!details.canceled) setOwnLayout(next);
    },
    changeSort: (next: DataTableSort | null, details: ChangeDetails) => {
      onSortChange?.(next, details);
      if (!details.canceled) setOwnSort(next);
    },
    changeCollapsed,
    fold: (event: MouseEvent) =>
      changeCollapsed(isAllClosed ? [] : branches, changeFrom("group-press", event.nativeEvent)),
  });

  return (
    <div {...rest} className={classes("culmen-pivot-table", className)} data-density={density}>
      {!fixed && (
        <Fields
          layout={layout}
          fields={fields}
          hasGroups={branches.length > 0}
          isAllClosed={isAllClosed}
          onLayoutChange={actions.changeLayout}
          onFold={actions.fold}
          onSaid={setStatus}
        />
      )}
      <Grid
        className="culmen-pivot-table__grid"
        aria-label={label}
        isOutline
        density={density}
        source={pivot.rows}
        columns={table.columns}
        sort={sort}
        collapsedGroups={collapsed}
        empty={empty}
        onSortChange={actions.changeSort}
        onCollapsedGroupsChange={actions.changeCollapsed}
      />
      {table.leftOut > 0 && (
        <div className="culmen-pivot-table__notice" role="status" ref={announceNotice}>
          {t("pivotTable.leftOut", { count: table.leftOut })}
        </div>
      )}
      <div className="culmen-pivot-table__status" aria-live="polite" ref={speaker}>
        {status}
      </div>
    </div>
  );
}
