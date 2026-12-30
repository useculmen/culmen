import { browserStore } from "@culmen/core";
import { browserStorage } from "@culmen/core/url-state";
import { firstTiles, isTileKind, isViewTile, type Tile } from "../results/tiles.ts";
import { kinds, sample, type Workflow } from "./steps.ts";

export interface Saved {
  draft: Workflow;
  published: Workflow;
  tiles: readonly Tile[];
  views: Readonly<Record<string, unknown>>;
}

const key = "workflow-studio";

const isWorkflow = (value: Partial<Workflow> | undefined) =>
  Array.isArray(value?.links) &&
  Array.isArray(value.nodes) &&
  value.links.every(({ from, to }) =>
    [from, to].every((end) => value.nodes?.some(({ id }) => id === end)),
  ) &&
  value.nodes.every(
    ({ kind, label, x, y, settings }) =>
      kinds.some(({ id }) => id === kind) &&
      typeof label === "string" &&
      [x, y].every(Number.isFinite) &&
      Object.values(settings).every((setting) => typeof setting === "string"),
  );

const areTiles = (tiles: readonly Tile[] | undefined) =>
  Array.isArray(tiles) &&
  new Set(tiles.map(({ id }) => id)).size === tiles.length &&
  tiles.every(
    ({ id, x, y, width, height }) =>
      (isTileKind(id) || isViewTile(id)) && [x, y, width, height].every(Number.isFinite),
  );

const first = (): Saved => ({ draft: sample, published: sample, tiles: firstTiles, views: {} });

const isSaved = (value: unknown) => {
  const saved = value as Partial<Saved> | null;
  return isWorkflow(saved?.draft) && isWorkflow(saved?.published) && areTiles(saved?.tiles);
};

const store = browserStore<Saved>(key, { fallback: first, accept: isSaved });

export const readSaved = (): Saved => {
  const saved = store.read();
  const views = saved.views ?? {};
  const tiles = saved.tiles.filter(({ id }) => !isViewTile(id) || Object.hasOwn(views, id));
  return { ...saved, tiles, views };
};

export const save = (change: Partial<Saved>) => store.write({ ...readSaved(), ...change });

export const onSaved = (listener: () => void) => browserStorage(key).subscribe(listener);
