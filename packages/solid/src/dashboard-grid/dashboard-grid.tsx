import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  deep,
  For,
  merge,
  omit,
  Show,
  untrack,
} from "solid-js";
import type { Component } from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";
import { attributeChange, dashboardGridMessages, type SpecProps } from "@culmen/core";
import {
  columnCount,
  readingOrder,
  sameValue,
  settleTiles,
  type DashboardChangeDetails,
  type DashboardTile,
  type TileStep,
} from "@culmen/core/engines/dashboard";
import {
  dashboardPrimitive,
  type DashboardPrimitiveOptions,
} from "@culmen/core/engines/dashboard-primitive";
import type spec from "@culmen/core/specs/dashboard-grid";
import { dragHandleIcon, moreHorizontalIcon } from "@culmen/icons";
import { usePrimitive } from "@ui-sdk/solid/primitive";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { DashboardGridMenuProps, DashboardMenuPlace } from "./dashboard-grid-menu.tsx";

export type { DashboardChangeDetails, DashboardTile };

type DashboardGridSpecProps = SpecProps<typeof spec>;

export interface DashboardGridProps<T extends DashboardTile>
  extends
    DashboardGridSpecProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, "children" | keyof DashboardGridSpecProps> {
  tiles?: readonly T[];
  defaultTiles?: readonly T[];
  onTilesChange?: (tiles: readonly T[], details: DashboardChangeDetails<T>) => void;
  columns?: number;
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  children?: (tile: T) => JSX.Element;
}

export function DashboardGrid<T extends DashboardTile>(props: DashboardGridProps<T>) {
  const { t } = useMessages(dashboardGridMessages);
  const merged = merge({ readOnly: false, columns: 12, headingLevel: 3 } as const, props);
  const rest = omit(
    merged,
    "readOnly",
    "tiles",
    "defaultTiles",
    "onTilesChange",
    "columns",
    "headingLevel",
    "children",
    "class",
  );
  const id = createUniqueId();
  const [own, setOwn] = createSignal<readonly T[]>(untrack(() => props.defaultTiles ?? []));
  const columns = createMemo(() => columnCount(merged.columns));
  const tiles = createMemo(() => settleTiles(deep(props.tiles ?? own()), columns()));
  const byId = createMemo(() => new Map(tiles().map((tile) => [tile.id, tile])));
  const order = createMemo(() => readingOrder(tiles()).map((tile) => tile.id), {
    equals: sameValue,
  });

  const { api, slot: useSlot } = usePrimitive(
    dashboardPrimitive,
    () =>
      ({
        tiles: tiles(),
        columns: columns(),
        readOnly: merged.readOnly,
        onTilesChange: (next, details) => {
          props.onTilesChange?.(
            next as readonly T[],
            attributeChange(details) as unknown as DashboardChangeDetails<T>,
          );
          if (!details.canceled) setOwn(() => next as readonly T[]);
        },
        message: ({ type, ...values }) => t(`dashboardGrid.${type}`, values as never),
      }) satisfies DashboardPrimitiveOptions,
  );

  createEffect(
    () => {
      order();
      return typeof document === "undefined" ? null : document.activeElement;
    },
    (focused) => {
      if (document.activeElement !== document.body || !(focused instanceof HTMLElement)) return;
      if (focused.isConnected) focused.focus({ preventScroll: true });
    },
  );

  const [menu, setMenu] = createSignal<DashboardMenuPlace | null>(null);
  const [menuOpen, setMenuOpen] = createSignal(false);
  const [Loaded, setLoaded] = createSignal<Component<DashboardGridMenuProps> | null>(null);
  const openMenu = (tile: string, anchor: HTMLElement) => {
    setMenu({ tile, anchor, isStacked: api.isStacked() });
    setMenuOpen(true);
    if (!untrack(Loaded))
      void import("./dashboard-grid-menu.tsx").then(
        ({ DashboardGridMenu }) => setLoaded(() => DashboardGridMenu),
        (error: unknown) => {
          setMenuOpen(false);
          throw error;
        },
      );
  };

  const Tile = (tileProps: { id: string }) => {
    const tile = createMemo(() => byId().get(tileProps.id), { equals: sameValue });
    const view = merge(() => tile() ?? {});
    const part = () => ({ value: tileProps.id });
    const item = useSlot("tile", part, { class: "culmen-dashboard-grid__tile" });
    const header = useSlot("header", part, { class: "culmen-dashboard-grid__header" });
    const corner = useSlot("corner", part, { class: "culmen-dashboard-grid__corner" });
    const menuButton = useSlot("menu", part);
    return (
      <Show when={tile()}>
        {(shown) => (
          <li {...item} data-tile={tileProps.id}>
            <div {...header}>
              <Dynamic
                component={`h${merged.headingLevel}` as const}
                class="culmen-dashboard-grid__title"
              >
                {shown().label}
              </Dynamic>
              <Show when={!merged.readOnly}>
                <span class="culmen-dashboard-grid__grip" data-grip="">
                  <Icon icon={dragHandleIcon} size="sm" decorative />
                </span>
                <IconButton
                  {...menuButton}
                  class="culmen-dashboard-grid__menu"
                  icon={moreHorizontalIcon}
                  size="sm"
                  tooltip={false}
                  aria-label={t("dashboardGrid.actions", { tile: shown().label })}
                  aria-describedby={`${id}-hint`}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen() && menu()?.tile === tileProps.id ? "true" : "false"}
                  onClick={(event) => openMenu(tileProps.id, event.currentTarget)}
                />
              </Show>
            </div>
            <Show when={props.children}>
              {(content) => (
                <div class="culmen-dashboard-grid__content">{content()(view as T)}</div>
              )}
            </Show>
            <Show when={!merged.readOnly}>
              <span {...corner} />
            </Show>
          </li>
        )}
      </Show>
    );
  };

  const group = useSlot("root", () => ({}), rest);
  const grid = useSlot("grid", () => ({}), { class: "culmen-dashboard-grid__grid" });
  const landing = useSlot("landing", () => ({}), { class: "culmen-dashboard-grid__landing" });
  const empty = useSlot("empty", () => ({}), { class: "culmen-dashboard-grid__empty" });

  return (
    <div
      role="group"
      {...group}
      class={["culmen-dashboard-grid", merged.class]}
      data-read-only={merged.readOnly ? "" : undefined}
    >
      <Show when={!merged.readOnly}>
        <span class="culmen-dashboard-grid__hint" id={`${id}-hint`}>
          {t("dashboardGrid.hint")}
        </span>
      </Show>
      <Show when={order().length > 0} fallback={<p {...empty}>{t("dashboardGrid.empty")}</p>}>
        <div {...grid}>
          <div {...landing} />
          <ul class="culmen-dashboard-grid__tiles" role="list">
            <For each={order()}>{(tile) => <Tile id={tile} />}</For>
          </ul>
        </div>
      </Show>
      <Show when={Loaded()}>
        {(Ready) => (
          <Show when={menu()}>
            {(place) => (
              <Dynamic
                component={Ready()}
                place={place()}
                isGone={merged.readOnly || !byId().has(place().tile)}
                onMove={(x: TileStep, y: TileStep, event: Event) =>
                  api.step(place().tile, x, y, "menu-press", event)
                }
                onSize={(width: TileStep, height: TileStep, event: Event) =>
                  api.stepSize(place().tile, width, height, "menu-press", event)
                }
                onRemove={(event: Event) => api.remove({ tile: place().tile }, event)}
                onClose={() => setMenuOpen(false)}
                finalFocus={() => api.targetFor(place().tile)}
              />
            )}
          </Show>
        )}
      </Show>
    </div>
  );
}
