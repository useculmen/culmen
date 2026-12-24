"use client";

import { dashboardGridMessages } from "@culmen/core";
import { sameValue, type DashboardTile } from "@culmen/core/engines/dashboard";
import type { dashboardPrimitive } from "@culmen/core/engines/dashboard-primitive";
import { dragHandleIcon, moreHorizontalIcon } from "@culmen/icons";
import type { PrimitiveHandle } from "@ui-sdk/react/primitive";
import { memo, type MouseEvent, type ReactNode } from "react";
import { IconButton } from "../icon-button/icon-button.tsx";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Part } from "../part.tsx";

export interface TileActions {
  openMenu: (id: string, event: MouseEvent<HTMLElement>) => void;
}

interface SharedProps<T extends DashboardTile> {
  grid: PrimitiveHandle<typeof dashboardPrimitive>;
  hintId: string;
  actions: TileActions;
  headingLevel: 2 | 3 | 4 | 5 | 6;
  readOnly: boolean;
  content: ((tile: T) => ReactNode) | undefined;
}

interface TileProps<T extends DashboardTile> extends SharedProps<T> {
  tile: T;
  isMenuOpen: boolean;
}

function ContentParts<T extends DashboardTile>({
  tile,
  content,
}: {
  tile: T;
  content: (tile: T) => ReactNode;
}) {
  return <div className="culmen-dashboard-grid__content">{content(tile)}</div>;
}

const Content = memo(ContentParts, sameValue) as typeof ContentParts;

function TileParts<T extends DashboardTile>({
  grid,
  hintId,
  actions,
  headingLevel,
  readOnly,
  content,
  tile,
  isMenuOpen,
}: TileProps<T>) {
  const { t } = useMessages(dashboardGridMessages);
  const { id, label } = tile;
  const part = { value: id };
  const Heading = `h${headingLevel}` as const;
  return (
    <Part
      of={grid}
      slot="tile"
      keyed={part}
      as="li"
      className="culmen-dashboard-grid__tile"
      data-tile={id}
    >
      <Part of={grid} slot="header" keyed={part} as="div" className="culmen-dashboard-grid__header">
        <Heading className="culmen-dashboard-grid__title">{label}</Heading>
        {!readOnly && (
          <>
            <span className="culmen-dashboard-grid__grip" data-grip="">
              <Icon icon={dragHandleIcon} size="sm" decorative />
            </span>
            <Part
              of={grid}
              slot="menu"
              keyed={part}
              as="button"
              render={
                <IconButton
                  className="culmen-dashboard-grid__menu"
                  icon={moreHorizontalIcon}
                  size="sm"
                  tooltip={false}
                  aria-label={t("dashboardGrid.actions", { tile: label })}
                  aria-describedby={hintId}
                  aria-haspopup="menu"
                  aria-expanded={isMenuOpen}
                  onClick={(event) => actions.openMenu(id, event)}
                />
              }
            />
          </>
        )}
      </Part>
      {content && <Content tile={tile} content={content} />}
      {!readOnly && (
        <Part
          of={grid}
          slot="corner"
          keyed={part}
          as="span"
          className="culmen-dashboard-grid__corner"
        />
      )}
    </Part>
  );
}

const Tile = memo(TileParts, sameValue) as typeof TileParts;

export interface TilesProps<T extends DashboardTile> extends SharedProps<T> {
  tiles: readonly T[];
  menuTile: string | undefined;
}

export function Tiles<T extends DashboardTile>({ tiles, menuTile, ...shared }: TilesProps<T>) {
  return (
    <ul className="culmen-dashboard-grid__tiles" role="list">
      {tiles.map((tile) => (
        <Tile key={tile.id} {...shared} tile={tile} isMenuOpen={menuTile === tile.id} />
      ))}
    </ul>
  );
}
