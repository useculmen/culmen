import {
  createEffect,
  createMemo,
  createSignal,
  deep,
  flush,
  For,
  omit,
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
  addableFields,
  createPivot,
  pivotAddMenu,
  pivotFieldMenu,
  pivotItems,
  type PivotField,
  type PivotLayout,
  type PivotMenu,
  type PivotPlace,
  type PivotSource,
  type PivotStep,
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
import type { PivotMenuProps } from "./pivot-menu.tsx";
import { createNotice, createSpeaker } from "../speaker.ts";

type PivotTableSpecProps = SpecProps<typeof spec>;

export interface PivotTableProps
  extends
    PivotTableSpecProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof PivotTableSpecProps | "children"> {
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

const zones = ["rows", "columns", "measures"] as const;

const emptyLayout: PivotLayout = { rows: [], columns: [], measures: [] };

const noFilters: readonly FilterRule[] = [];

export function PivotTable(props: PivotTableProps) {
  const { t, locale } = useMessages(pivotTableMessages);
  const rest = omit(
    props,
    "aria-label",
    "source",
    "fields",
    "density",
    "fixed",
    "layout",
    "defaultLayout",
    "filters",
    "sort",
    "defaultSort",
    "collapsedGroups",
    "defaultCollapsedGroups",
    "empty",
    "onLayoutChange",
    "onSortChange",
    "onCollapsedGroupsChange",
    "class",
  );
  const speaker = createSpeaker(() => ({ level: "quiet" }));
  const [ownLayout, setOwnLayout] = createSignal(untrack(() => props.defaultLayout ?? emptyLayout));
  const [ownSort, setOwnSort] = createSignal(untrack(() => props.defaultSort ?? null));
  const [ownCollapsed, setOwnCollapsed] = createSignal(
    untrack(() => props.defaultCollapsedGroups ?? []),
  );
  const [menu, setMenu] = createSignal<(PivotMenu & { anchor: HTMLElement }) | null>(null);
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
  let afterMenu: PivotPlace | undefined;

  const zoneName = (zone: PivotZone) => t(`pivotTable.${zone}`);
  const itemsOf = (zone: PivotZone) => pivotItems(layout(), known(), zone, t);

  const change = ({ layout: next, reason, place, said }: PivotStep, origin: ChangeOrigin) => {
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

  const buttonAt = ({ zone, at }: PivotPlace) => {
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
        (loaded) => setMenuComponent(() => loaded.PivotMenu),
        () => setMenuOpen(false),
      );
  };

  const openMenu = (next: PivotMenu, anchor: HTMLElement) => {
    afterMenu = undefined;
    setMenu({ ...next, anchor });
    setMenuOpen(true);
    loadMenu();
  };

  const isOpenAt = (zone: PivotZone, at: number) =>
    isMenuOpen() && menu()?.zone === zone && menu()?.at === at ? "true" : "false";

  return (
    <div
      {...rest}
      ref={[
        props.ref,
        (element: HTMLDivElement) => {
          root = element;
        },
      ]}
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
                          onClick={(event) =>
                            openMenu(
                              pivotFieldMenu(layout(), known(), { zone, at }, t),
                              event.currentTarget,
                            )
                          }
                        >
                          {label()}
                        </Button>
                      </li>
                    )}
                  </For>
                </ul>
                <Show when={addableFields(layout(), known(), zone).length > 0}>
                  <IconButton
                    class="culmen-pivot-table__add"
                    icon={addIcon}
                    size="sm"
                    aria-label={t("pivotTable.add", { zone: zoneName(zone) })}
                    aria-haspopup="menu"
                    aria-expanded={isOpenAt(zone, -1)}
                    onClick={(event) =>
                      openMenu(pivotAddMenu(layout(), known(), zone, t), event.currentTarget)
                    }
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
                anchor={place().anchor}
                menu={place()}
                onStep={change}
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
