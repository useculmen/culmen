import {
  createEffect,
  createMemo,
  createSignal,
  deep,
  flush,
  For,
  onSettled,
  Show,
  untrack,
  type Component,
} from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";
import {
  createChange,
  pivotTableMessages,
  type ChangeDetails,
  type ChangeOrigin,
  type SpecProps,
  keepEqual,
} from "@culmen/core";
import type { DataTableSort } from "@culmen/core/data-table";
import {
  addMeasure,
  createPivot,
  freeSummaries,
  moveBy,
  placeOnAxis,
  removeAt,
  setSummary,
  summariesOf,
  type PivotField,
  type PivotLayout,
  type PivotSource,
  type PivotZone,
} from "@culmen/core/engines/pivot";
import type { FilterRule } from "@culmen/core/filter";
import type spec from "@culmen/core/specs/pivot-table";
import { addIcon, chevronsUpDownIcon } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { changeFrom } from "../change.ts";
import { DataGrid } from "../data-grid/data-grid.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { PivotChoice, PivotMenuPlace, PivotMenuProps } from "./pivot-menu.tsx";
import { createNotice, createSpeaker } from "../speaker.ts";

type PivotTableSpecProps = SpecProps<typeof spec>;

export interface PivotTableProps extends PivotTableSpecProps {
  "aria-label": string;
  source: PivotSource;
  fields: readonly PivotField[];
  layout?: PivotLayout;
  defaultLayout?: PivotLayout;
  filters?: readonly FilterRule[];
  sort?: DataTableSort | null;
  defaultSort?: DataTableSort | null;
  collapsedGroups?: readonly string[];
  defaultCollapsedGroups?: readonly string[];
  empty?: JSX.Element;
  onLayoutChange?: (layout: PivotLayout, details: ChangeDetails) => void;
  onSortChange?: (sort: DataTableSort | null, details: ChangeDetails) => void;
  onCollapsedGroupsChange?: (keys: readonly string[], details: ChangeDetails) => void;
  class?: string;
}

interface Place {
  zone: PivotZone;
  at: number;
}

type LayoutReason = "field-add" | "field-move" | "field-remove" | "summary-change";

const zones = ["rows", "columns", "measures"] as const;

const emptyLayout: PivotLayout = { rows: [], columns: [], measures: [] };

const noFilters: readonly FilterRule[] = [];

export function PivotTable(props: PivotTableProps) {
  const { t, locale } = useMessages(pivotTableMessages);
  const speaker = createSpeaker(() => ({ level: "quiet" }));
  const [ownLayout, setOwnLayout] = createSignal(untrack(() => props.defaultLayout ?? emptyLayout));
  const [ownSort, setOwnSort] = createSignal(untrack(() => props.defaultSort ?? null));
  const [ownCollapsed, setOwnCollapsed] = createSignal(
    untrack(() => props.defaultCollapsedGroups ?? []),
  );
  const [menu, setMenu] = createSignal<(PivotMenuPlace & Place) | null>(null);
  const [isMenuOpen, setMenuOpen] = createSignal(false);
  const [Menu, setMenuComponent] = createSignal<Component<PivotMenuProps> | null>(null);
  const [status, setStatus] = createSignal("");

  const layout = createMemo<PivotLayout>((last) =>
    keepEqual(last, props.layout ? deep(props.layout) : ownLayout()),
  );
  const known = createMemo<readonly PivotField[]>((last) => keepEqual(last, deep(props.fields)));
  const sort = createMemo(() => (props.sort === undefined ? ownSort() : props.sort));
  const collapsed = createMemo(() => props.collapsedGroups ?? ownCollapsed());
  const settings = createMemo(() => ({
    source: props.source,
    fields: known(),
    layout: layout(),
    filters: deep(props.filters ?? noFilters),
    sort: sort(),
    locale: locale(),
  }));
  const pivot = untrack(() => createPivot(settings(), t));
  const [table, setTable] = createSignal(pivot.table());
  createEffect(settings, (next) => untrack(() => pivot.update(next)), { defer: true });
  onSettled(() => {
    const show = () => setTable(pivot.table());
    const unsubscribe = pivot.subscribe(show);
    const disconnect = pivot.connect();
    show();
    return () => {
      unsubscribe();
      disconnect();
    };
  });

  const branches = createMemo(() => {
    table();
    return layout().rows.length > 1 ? pivot.openGroups() : [];
  });
  const isAllClosed = createMemo(() => {
    const closed = new Set(collapsed());
    return branches().every((id) => closed.has(id));
  });

  let root!: HTMLDivElement;
  let afterMenu: Place | undefined;

  const fieldOf = (key: string) => known().find((field) => field.key === key);
  const labelOf = (key: string) => fieldOf(key)?.label ?? key;
  const zoneName = (zone: PivotZone) => t(`pivotTable.${zone}`);
  const itemsOf = (zone: PivotZone): string[] =>
    zone === "measures"
      ? layout().measures.map(({ key, summary }) =>
          t(`pivotTable.${summary}`, { field: labelOf(key) }),
        )
      : layout()[zone].map(labelOf);

  const change = (
    next: PivotLayout,
    reason: LayoutReason,
    origin: ChangeOrigin,
    place: Place,
    said: string,
  ) => {
    const details = createChange(reason, origin);
    props.onLayoutChange?.(next, details);
    if (details.canceled) return;
    setOwnLayout(next);
    setStatus(said);
    afterMenu = place;
    flush();
  };

  const changeCollapsed = (keys: readonly string[], details: ChangeDetails) => {
    props.onCollapsedGroupsChange?.(keys, details);
    if (!details.canceled) setOwnCollapsed(keys);
  };

  const buttonAt = ({ zone, at }: Place) => {
    const list = root.querySelector(`[data-zone="${zone}"]`);
    const fields = list?.querySelectorAll<HTMLElement>(".culmen-pivot-table__field") ?? [];
    return (
      fields[Math.min(at, fields.length - 1)] ??
      list?.querySelector<HTMLElement>(".culmen-pivot-table__add") ??
      null
    );
  };

  createEffect(
    () => {
      layout();
      return typeof document === "undefined" ? null : document.activeElement;
    },
    (focused) => {
      if (afterMenu && focused && !focused.isConnected) buttonAt(afterMenu)?.focus();
    },
    { defer: true },
  );

  const loadMenu = () => {
    if (!untrack(Menu))
      void import("./pivot-menu.tsx").then(
        ({ PivotMenu }) => setMenuComponent(() => PivotMenu),
        () => setMenuOpen(false),
      );
  };

  const openMenu = (place: PivotMenuPlace & Place) => {
    afterMenu = undefined;
    setMenu(place);
    setMenuOpen(true);
    loadMenu();
  };

  const editItem = (zone: PivotZone, at: number, anchor: HTMLElement) => {
    const now = layout();
    const label = itemsOf(zone)[at]!;
    const count = now[zone].length;
    const measure = zone === "measures" ? now.measures[at] : undefined;
    const measured = measure && fieldOf(measure.key);
    const summaries = measured ? summariesOf(measured) : [];
    const free = measured ? freeSummaries(now, measured) : [];
    const step = (by: -1 | 1): PivotChoice => ({
      label: t(by < 0 ? "pivotTable.moveEarlier" : "pivotTable.moveLater"),
      isDisabled: at + by < 0 || at + by >= count,
      act: (origin) =>
        change(
          moveBy(now, zone, at, by),
          "field-move",
          origin,
          { zone, at: at + by },
          t("pivotTable.moved", { field: label, zone: zoneName(zone), position: at + by + 1 }),
        ),
    });
    const other = zone === "rows" ? "columns" : "rows";
    openMenu({
      zone,
      at,
      anchor,
      label,
      summary: summaries.findIndex((summary) => summary === measure?.summary),
      summaries: summaries.map((summary) => {
        const said = t(`pivotTable.${summary}`, { field: measured!.label });
        return {
          label: said,
          isDisabled: summary !== measure?.summary && !free.includes(summary),
          act: (origin) =>
            change(setSummary(now, at, summary), "summary-change", origin, { zone, at }, said),
        };
      }),
      choices: [
        step(-1),
        step(1),
        ...(zone === "measures"
          ? []
          : [
              {
                label: t(other === "rows" ? "pivotTable.moveToRows" : "pivotTable.moveToColumns"),
                act: (origin: ChangeOrigin) =>
                  change(
                    placeOnAxis(now, now[zone][at]!, other),
                    "field-move",
                    origin,
                    { zone: other, at: now[other].length },
                    t("pivotTable.moved", {
                      field: label,
                      zone: zoneName(other),
                      position: now[other].length + 1,
                    }),
                  ),
              },
            ]),
        {
          label: t("pivotTable.remove"),
          act: (origin) =>
            change(
              removeAt(now, zone, at),
              "field-remove",
              origin,
              { zone, at },
              t("pivotTable.removed", { field: label, zone: zoneName(zone) }),
            ),
        },
      ],
    });
  };

  const addable = (zone: PivotZone) =>
    known().filter((field) =>
      zone === "measures"
        ? freeSummaries(layout(), field).length > 0
        : !layout()[zone].includes(field.key),
    );

  const addItem = (zone: PivotZone, anchor: HTMLElement) => {
    const now = layout();
    const at = now[zone].length;
    openMenu({
      zone,
      at: -1,
      anchor,
      label: t("pivotTable.add", { zone: zoneName(zone) }),
      summary: -1,
      summaries: [],
      choices: addable(zone).map((field) => ({
        label: field.label,
        act: (origin) =>
          change(
            zone === "measures" ? addMeasure(now, field) : placeOnAxis(now, field.key, zone),
            "field-add",
            origin,
            { zone, at },
            t("pivotTable.added", { field: field.label, zone: zoneName(zone) }),
          ),
      })),
    });
  };

  const isOpenAt = (zone: PivotZone, at: number) =>
    isMenuOpen() && menu()?.zone === zone && menu()?.at === at ? "true" : "false";

  return (
    <div
      ref={root}
      class={["culmen-pivot-table", props.class]}
      data-density={props.density ?? "comfortable"}
    >
      <Show when={!props.fixed}>
        <div
          class="culmen-pivot-table__fields"
          role="group"
          aria-label={t("pivotTable.fields")}
          onPointerEnter={loadMenu}
          onFocusIn={loadMenu}
        >
          <For each={zones}>
            {(zone) => (
              <div class="culmen-pivot-table__zone" data-zone={zone}>
                <span class="culmen-pivot-table__zone-label">{zoneName(zone)}</span>
                <ul class="culmen-pivot-table__list" role="list" aria-label={zoneName(zone)}>
                  <For each={itemsOf(zone)} keyed={false}>
                    {(label, at) => (
                      <li class="culmen-pivot-table__item">
                        <Button
                          class="culmen-pivot-table__field"
                          variant="outline"
                          size="sm"
                          aria-haspopup="menu"
                          aria-expanded={isOpenAt(zone, at)}
                          onClick={(event) => editItem(zone, at, event.currentTarget)}
                        >
                          {label()}
                        </Button>
                      </li>
                    )}
                  </For>
                </ul>
                <Show when={addable(zone).length > 0}>
                  <IconButton
                    class="culmen-pivot-table__add"
                    icon={addIcon}
                    size="sm"
                    aria-label={t("pivotTable.add", { zone: zoneName(zone) })}
                    aria-haspopup="menu"
                    aria-expanded={isOpenAt(zone, -1)}
                    onClick={(event) => addItem(zone, event.currentTarget)}
                  />
                </Show>
                <Show when={zone === "rows" && branches().length > 0}>
                  <IconButton
                    class="culmen-pivot-table__fold"
                    icon={chevronsUpDownIcon}
                    size="sm"
                    aria-label={t(isAllClosed() ? "pivotTable.openAll" : "pivotTable.closeAll")}
                    onClick={(event) =>
                      changeCollapsed(
                        isAllClosed() ? [] : branches(),
                        changeFrom("group-press", event),
                      )
                    }
                  />
                </Show>
              </div>
            )}
          </For>
        </div>
      </Show>
      <DataGrid
        class="culmen-pivot-table__grid"
        aria-label={props["aria-label"]}
        isOutline
        density={props.density ?? "comfortable"}
        source={pivot.rows}
        columns={table().columns}
        sort={sort()}
        collapsedGroups={collapsed()}
        empty={props.empty}
        onSortChange={(next, details) => {
          props.onSortChange?.(next, details);
          if (!details.canceled) setOwnSort(next);
        }}
        onCollapsedGroupsChange={changeCollapsed}
      />
      <Show when={table().leftOut > 0}>
        <div
          class="culmen-pivot-table__notice"
          role="status"
          ref={createNotice(() => ({ priority: "whenever" }))}
        >
          {t("pivotTable.leftOut", { count: table().leftOut })}
        </div>
      </Show>
      <div class="culmen-pivot-table__status" aria-live="polite" ref={speaker}>
        {status()}
      </div>
      <Show when={Menu()}>
        {(Loaded) => (
          <Show when={menu()}>
            {(place) => (
              <Dynamic
                component={Loaded()}
                place={place()}
                onClose={() => setMenuOpen(false)}
                finalFocus={() => (afterMenu ? buttonAt(afterMenu) : place().anchor)}
              />
            )}
          </Show>
        )}
      </Show>
    </div>
  );
}
