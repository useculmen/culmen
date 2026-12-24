"use client";

import { attributeChange, dashboardGridMessages } from "@culmen/core";
import {
  columnCount,
  readingOrder,
  settleTiles,
  type DashboardChangeDetails,
  type DashboardTile,
} from "@culmen/core/engines/dashboard";
import { dashboardPrimitive } from "@culmen/core/engines/dashboard-primitive";
import { usePrimitive } from "@ui-sdk/react/primitive";
import { useId, useMemo, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { classes } from "../classes.ts";
import type { MenuFocus } from "../lazy-menu.ts";
import { useMessages } from "../locale/locale.tsx";
import { Part } from "../part.tsx";
import { useStableActions } from "../stable-actions.ts";
import { useStableHandle } from "../stable-handle.ts";
import { Tiles } from "./dashboard-tile.tsx";
import type { DashboardGridProps } from "./types.ts";

interface MenuPlace {
  tile: string;
  anchor: HTMLElement;
  isStacked: boolean;
}

const loadMenu = () => import("./dashboard-grid-menu.tsx");

type LoadedMenu = Awaited<ReturnType<typeof loadMenu>>;

export function DashboardGrid<T extends DashboardTile>({
  readOnly = false,
  tiles: given,
  defaultTiles,
  onTilesChange,
  columns: wanted = 12,
  headingLevel = 3,
  children,
  className,
  ...rest
}: DashboardGridProps<T>) {
  const { t } = useMessages(dashboardGridMessages);
  const hintId = useId();
  const [own, setOwn] = useState<readonly T[]>(() => defaultTiles ?? []);
  const columns = columnCount(wanted);
  const stored = given ?? own;
  const tiles = useMemo(() => settleTiles(stored, columns), [stored, columns]);
  const ordered = useMemo(() => readingOrder(tiles), [tiles]);

  const handle = usePrimitive(dashboardPrimitive, {
    tiles,
    columns,
    readOnly,
    onTilesChange: (next, details) => {
      onTilesChange?.(
        next as readonly T[],
        attributeChange(details) as unknown as DashboardChangeDetails<T>,
      );
      if (!details.canceled) setOwn(next as readonly T[]);
    },
    message: ({ type, ...values }) => t(`dashboardGrid.${type}`, values as never),
  });
  const grid = useStableHandle(handle);

  const [Menu, setMenu] = useState<LoadedMenu>();
  const [menu, setPlace] = useState<MenuPlace | null>(null);
  const [menuFocus, setMenuFocus] = useState<MenuFocus | null>(null);
  if (menuFocus && (readOnly || !tiles.some(({ id }) => id === menu?.tile))) setMenuFocus(null);

  const actions = useStableActions({
    openMenu: (tile: string, { currentTarget, detail }: MouseEvent<HTMLElement>) => {
      setPlace({ tile, anchor: currentTarget, isStacked: grid.api.isStacked() });
      setMenuFocus(detail === 0 ? "first" : "popup");
      if (Menu) return;
      void loadMenu().then(setMenu, (error: unknown) => {
        setMenuFocus(null);
        throw error;
      });
    },
  });

  return (
    <Part
      role="group"
      {...rest}
      of={handle}
      slot="root"
      keyed={{}}
      as="div"
      className={classes("culmen-dashboard-grid", className)}
      data-read-only={readOnly ? "" : undefined}
    >
      {!readOnly && (
        <span className="culmen-dashboard-grid__hint" id={hintId}>
          {t("dashboardGrid.hint")}
        </span>
      )}
      {ordered.length > 0 ? (
        <Part of={handle} slot="grid" keyed={{}} as="div" className="culmen-dashboard-grid__grid">
          <Part
            of={handle}
            slot="landing"
            keyed={{}}
            as="div"
            className="culmen-dashboard-grid__landing"
          />
          <Tiles
            grid={grid}
            hintId={hintId}
            actions={actions}
            headingLevel={headingLevel}
            readOnly={readOnly}
            content={children}
            tiles={ordered}
            menuTile={menuFocus ? menu?.tile : undefined}
          />
        </Part>
      ) : (
        <Part of={handle} slot="empty" keyed={{}} as="p" className="culmen-dashboard-grid__empty">
          {t("dashboardGrid.empty")}
        </Part>
      )}
      {Menu && menu && (
        <Menu.DashboardGridMenu
          anchor={menu.anchor}
          focus={menuFocus}
          isStacked={menu.isStacked}
          onMove={(x, y, event) => grid.api.step(menu.tile, x, y, "menu-press", event)}
          onSize={(width, height, event) =>
            grid.api.stepSize(menu.tile, width, height, "menu-press", event)
          }
          onRemove={(event) => flushSync(() => void grid.api.remove({ tile: menu.tile }, event))}
          onClose={() => setMenuFocus(null)}
          finalFocus={() => grid.api.targetFor(menu.tile)}
        />
      )}
    </Part>
  );
}
