import { findTilePlace } from "@culmen/core/engines/dashboard";
import type { DashboardTile } from "@culmen/solid/dashboard-grid";

export const columns = 12;

const figure = { width: 3, height: 2, minWidth: 2, minHeight: 2 };
const chart = { width: 6, height: 5, minWidth: 4, minHeight: 4 };

export const tileKinds = {
  runs: { label: "Runs", ...figure },
  finished: { label: "Finished", ...figure },
  failed: { label: "Failed", ...figure },
  time: { label: "Usual time", ...figure },
  perDay: { label: "Runs per day", ...chart, width: 8 },
  endings: { label: "How runs end", ...chart, width: 4 },
  failures: { label: "Failed runs", ...chart, width: 12 },
} as const;

export type TileKind = keyof typeof tileKinds;

export type ViewTile = `view-${string}`;

export interface Tile extends DashboardTile {
  id: TileKind | ViewTile;
}

export const isTileKind = (value: unknown): value is TileKind =>
  typeof value === "string" && Object.hasOwn(tileKinds, value);

export const isViewTile = (value: unknown): value is ViewTile =>
  typeof value === "string" && value.startsWith("view-");

const place = (tiles: readonly Tile[], tile: Tile): readonly Tile[] => [
  ...tiles,
  { ...tile, ...findTilePlace(tiles, columns, tile) },
];

export const addTile = (tiles: readonly Tile[], kind: TileKind) =>
  place(tiles, { id: kind, x: 0, y: 0, ...tileKinds[kind] });

export const addViewTile = (tiles: readonly Tile[], id: ViewTile, label: string) =>
  place(tiles, { id, label, x: 0, y: 0, ...chart, width: 12, height: 7 });

const firstKinds: readonly TileKind[] = ["runs", "finished", "failed", "time", "perDay", "endings"];

export const firstTiles = firstKinds.reduce<readonly Tile[]>(addTile, []);
