import { firstTiles, isTileKind, type Tile } from "../results/tiles.ts";
import { kinds, sample, type Workflow } from "./steps.ts";

export interface Saved {
  draft: Workflow;
  published: Workflow;
  tiles: readonly Tile[];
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
    ({ id, x, y, width, height }) => isTileKind(id) && [x, y, width, height].every(Number.isFinite),
  );

const first = (): Saved => ({ draft: sample, published: sample, tiles: firstTiles });

export const readSaved = (): Saved => {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null") as Partial<Saved> | null;
    return isWorkflow(saved?.draft) && isWorkflow(saved?.published) && areTiles(saved?.tiles)
      ? (saved as Saved)
      : first();
  } catch {
    return first();
  }
};

export const save = (change: Partial<Saved>) => {
  try {
    localStorage.setItem(key, JSON.stringify({ ...readSaved(), ...change }));
    return true;
  } catch {
    return false;
  }
};

export const onSaved = (listener: () => void) => {
  const hear = (event: StorageEvent) => {
    if (event.key === key || event.key === null) listener();
  };
  addEventListener("storage", hear);
  return () => removeEventListener("storage", hear);
};
