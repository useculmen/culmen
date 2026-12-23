import type { ChangeDetails } from "../../change.ts";
import type { ActionSpec, DataSpec } from "../../contract.ts";

export interface TilePlace {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TileLimits {
  minWidth?: number | undefined;
  minHeight?: number | undefined;
  maxWidth?: number | undefined;
  maxHeight?: number | undefined;
}

export interface DashboardTile extends TilePlace, TileLimits {
  id: string;
  label: string;
}

export interface DashboardChange<T extends DashboardTile = DashboardTile> {
  type: "move" | "resize" | "remove";
  tile: string;
  before: readonly T[];
}

export interface DashboardChangeDetails<
  T extends DashboardTile = DashboardTile,
> extends ChangeDetails {
  change: DashboardChange<T>;
}

export const dashboardData = {
  tiles: {
    type: "list",
    required: true,
    of: {
      id: { type: "string", required: true, holds: "A name for the tile that no other has" },
      label: { type: "string", required: true, holds: "The visible title of the tile" },
      x: { type: "number", required: true, holds: "The column it starts in, from 0" },
      y: { type: "number", required: true, holds: "The row it starts in, from 0" },
      width: { type: "number", required: true, holds: "How many columns it spans" },
      height: { type: "number", required: true, holds: "How many rows it spans" },
      minWidth: { type: "number", holds: "The fewest columns it can span" },
      minHeight: { type: "number", holds: "The fewest rows it can span" },
      maxWidth: { type: "number", holds: "The most columns it can span" },
      maxHeight: { type: "number", holds: "The most rows it can span" },
    },
    holds: "The tiles, each with its place and size in cells of the grid",
  },
  columns: { type: "number", holds: "How many columns the grid has, 12 when left out" },
} as const satisfies Record<string, DataSpec>;

export const dashboardActions = {
  move: {
    summary: "Move a tile to another place in the grid",
    inputs: {
      tile: { type: "string", required: true, holds: "The id of the tile" },
      x: { type: "number", required: true, holds: "The column it starts in, from 0" },
      y: { type: "number", required: true, holds: "The row it starts in, from 0" },
    },
    effect: "change",
  },
  resize: {
    summary: "Make a tile larger or smaller",
    inputs: {
      tile: { type: "string", required: true, holds: "The id of the tile" },
      width: { type: "number", required: true, holds: "How many columns it spans" },
      height: { type: "number", required: true, holds: "How many rows it spans" },
    },
    effect: "change",
  },
  remove: {
    summary: "Remove a tile",
    inputs: { tile: { type: "string", required: true, holds: "The id of the tile" } },
    effect: "change",
  },
} as const satisfies Record<string, ActionSpec>;
