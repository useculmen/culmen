import type { DashboardTile, TileLimits, TilePlace } from "./contract.ts";

const mostColumns = 100;
const mostRows = 1000;

const whole = (value: number | undefined, least: number, most: number, otherwise: number) =>
  Number.isFinite(value) ? Math.min(most, Math.max(least, Math.round(value!))) : otherwise;

export const columnCount = (columns: number | undefined): number =>
  whole(columns, 1, mostColumns, 12);

export const tileLimits = (tile: TileLimits, columns: number) => {
  const minWidth = whole(tile.minWidth, 1, columns, 1);
  const minHeight = whole(tile.minHeight, 1, mostRows, 1);
  return {
    minWidth,
    minHeight,
    maxWidth: whole(tile.maxWidth, minWidth, columns, columns),
    maxHeight: whole(tile.maxHeight, minHeight, mostRows, mostRows),
  };
};

export const samePlace = (one: TilePlace, other: TilePlace) =>
  one.x === other.x &&
  one.y === other.y &&
  one.width === other.width &&
  one.height === other.height;

const placeOf = ({ x, y, width, height }: TilePlace): TilePlace => ({ x, y, width, height });

export const placed = <T extends TilePlace>(tile: T, change: Partial<TilePlace>): T => {
  const next = { ...tile, ...change };
  return samePlace(tile, next) ? tile : next;
};

export const fitted = <T extends DashboardTile>(tile: T, columns: number): T => {
  const { minWidth, minHeight, maxWidth, maxHeight } = tileLimits(tile, columns);
  const width = whole(tile.width, minWidth, maxWidth, minWidth);
  const height = whole(tile.height, minHeight, maxHeight, minHeight);
  return placed(tile, {
    x: whole(tile.x, 0, columns - width, 0),
    y: whole(tile.y, 0, Number.MAX_SAFE_INTEGER, 0),
    width,
    height,
  });
};

export const createSkyline = (columns: number) => {
  const bottoms = Array.from({ length: columns }, () => 0);
  return {
    rest: (x: number, width: number) => Math.max(...bottoms.slice(x, x + width)),
    add: ({ x, y, width, height }: TilePlace) => {
      bottoms.fill(y + height, x, x + width);
    },
  };
};

export const readingOrder = <T extends TilePlace>(tiles: readonly T[]): T[] =>
  tiles.toSorted((one, other) => one.y - other.y || one.x - other.x);

export const stackDown = <T extends DashboardTile>(
  sequence: readonly T[],
  columns: number,
): T[] => {
  const skyline = createSkyline(columns);
  return sequence.map((tile) => {
    const next = placed(tile, { y: skyline.rest(tile.x, tile.width) });
    skyline.add(next);
    return next;
  });
};

export const inListOrder = <T extends DashboardTile>(
  list: readonly T[],
  tiles: readonly T[],
): readonly T[] => {
  const byId = new Map(tiles.map((tile) => [tile.id, tile]));
  const next = list.map((tile) => placed(tile, placeOf(byId.get(tile.id) ?? tile)));
  return next.every((tile, index) => tile === list[index]) ? list : next;
};

const withOwnIds = <T extends DashboardTile>(tiles: readonly T[]): readonly T[] => {
  const taken = new Set(tiles.map(({ id }) => id));
  if (taken.size === tiles.length) return tiles;
  const seen = new Set<string>();
  const counts = new Map<string, number>();
  return tiles.map((tile) => {
    if (!seen.has(tile.id)) {
      seen.add(tile.id);
      return tile;
    }
    let count = counts.get(tile.id) ?? 1;
    let id: string;
    do id = `${tile.id}-${++count}`;
    while (taken.has(id));
    counts.set(tile.id, count);
    taken.add(id);
    seen.add(id);
    return { ...tile, id };
  });
};

export const settleTiles = <T extends DashboardTile>(
  tiles: readonly T[],
  columns: number,
): readonly T[] => {
  const known = withOwnIds(tiles);
  const count = columnCount(columns);
  const sequence = readingOrder(known.map((tile) => fitted(tile, count)));
  return inListOrder(known, stackDown(sequence, count));
};

export const tileRows = (tiles: readonly TilePlace[]): number =>
  tiles.reduce((rows, { y, height }) => Math.max(rows, y + height), 0);

export const stackedTops = (tiles: readonly DashboardTile[]): Map<string, number> => {
  let top = 0;
  return new Map(
    readingOrder(tiles).map(({ id, height }) => {
      top += height;
      return [id, top - height];
    }),
  );
};
