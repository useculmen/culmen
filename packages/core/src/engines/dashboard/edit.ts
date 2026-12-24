import type { DashboardChange, DashboardTile, TilePlace } from "./contract.ts";
import {
  columnCount,
  createSkyline,
  fitted,
  inListOrder,
  placed,
  readingOrder,
  samePlace,
  settleTiles,
  stackDown,
  tileRows,
} from "./layout.ts";

export type TileStep = -1 | 0 | 1;

const put = <T extends DashboardTile>(
  tiles: readonly T[],
  tile: T,
  columns: number,
  isPast: (middle: number) => boolean = (middle) => middle < tile.y,
): readonly T[] => {
  const others = readingOrder(tiles.filter(({ id }) => id !== tile.id));
  const isBefore = ({ y, height }: T) => isPast(y + height / 2);
  const sequence = [
    ...others.filter(isBefore),
    tile,
    ...others.filter((other) => !isBefore(other)),
  ];
  return inListOrder(tiles, stackDown(sequence, columns));
};

const editTile = <T extends DashboardTile>(
  given: readonly T[],
  columns: number,
  id: string,
  edit: (tiles: readonly T[], tile: T, columns: number) => readonly T[],
) => {
  const count = columnCount(columns);
  const tiles = settleTiles(given, count);
  const tile = tiles.find((entry) => entry.id === id);
  return tile ? edit(tiles, tile, count) : tiles;
};

export const moveTile = <T extends DashboardTile>(
  given: readonly T[],
  columns: number,
  { tile: id, x, y }: { tile: string; x: number; y: number },
): readonly T[] =>
  editTile(given, columns, id, (tiles, tile, count) => {
    const next = fitted({ ...tile, x, y }, count);
    if (next.y <= tile.y) return put(tiles, next, count);
    return put(tiles, next, count, (middle) => middle <= next.y + next.height / 2);
  });

export const resizeTile = <T extends DashboardTile>(
  given: readonly T[],
  columns: number,
  { tile: id, width, height }: { tile: string; width: number; height: number },
): readonly T[] =>
  editTile(given, columns, id, (tiles, tile, count) =>
    put(tiles, fitted({ ...tile, width, height }, count), count),
  );

export const removeTile = <T extends DashboardTile>(
  given: readonly T[],
  columns: number,
  { tile: id }: { tile: string },
): readonly T[] =>
  editTile(given, columns, id, (tiles, tile, count) =>
    settleTiles(
      tiles.filter((entry) => entry !== tile),
      count,
    ),
  );

export const returnTile = <T extends DashboardTile>(
  given: readonly T[],
  columns: number,
  { tile: id, before }: Pick<DashboardChange<T>, "tile" | "before">,
): readonly T[] => {
  const count = columnCount(columns);
  const tiles = settleTiles(given, count);
  const order = readingOrder(before);
  const at = order.findIndex((tile) => tile.id === id);
  const old = order[at];
  if (!old) return tiles;
  const now = tiles.find((tile) => tile.id === id);
  const { x, y, width, height } = old;
  const next = fitted(now ? { ...now, x, y, width, height } : old, count);
  const wasBefore = (tile: T) => {
    const place = order.findIndex((entry) => entry.id === tile.id);
    return place < 0 ? tile.y + tile.height / 2 < y : place < at;
  };
  const others = readingOrder(tiles.filter((tile) => tile !== now));
  const sequence = [
    ...others.filter(wasBefore),
    next,
    ...others.filter((tile) => !wasBefore(tile)),
  ];
  return inListOrder(now ? tiles : [...tiles, next], stackDown(sequence, count));
};

const inTurn = <T extends DashboardTile>(sequence: readonly T[], columns: number): T[] => {
  const skyline = createSkyline(columns);
  let last: TilePlace = { x: -1, y: 0, width: 0, height: 0 };
  return sequence.map((tile) => {
    const { width } = tile;
    const isAfterLast = (start: number) => {
      const y = skyline.rest(start, width);
      return y > last.y || (y === last.y && start > last.x);
    };
    const x = isAfterLast(tile.x)
      ? tile.x
      : Array.from({ length: columns - width + 1 }, (_, start) => start)
          .toSorted((one, other) => Math.abs(one - tile.x) - Math.abs(other - tile.x))
          .find(isAfterLast)!;
    const next = placed(tile, { x, y: skyline.rest(x, width) });
    skyline.add(next);
    last = next;
    return next;
  });
};

const trade = <T extends DashboardTile>(first: T, second: T, columns: number): [T, T] => {
  const isOneRow = first.y === second.y;
  const start = isOneRow ? second.x + second.width - first.width : second.x;
  return [
    placed(second, { x: Math.min(first.x, columns - second.width) }),
    placed(first, { x: Math.min(Math.max(0, start), columns - first.width) }),
  ];
};

const shift = (before: readonly DashboardTile[], after: readonly DashboardTile[]) => {
  const places = new Map(before.map((tile) => [tile.id, tile]));
  return after.reduce((sum, { id, x, y }) => {
    const from = places.get(id)!;
    return sum + Math.abs(x - from.x) + Math.abs(y - from.y);
  }, 0);
};

const swapInOrder = <T extends DashboardTile>(order: readonly T[], at: number, columns: number) => {
  const [first, second] = [order[at]!, order[at + 1]!];
  const traded = inTurn(order.toSpliced(at, 2, ...trade(first, second, columns)), columns);
  const kept = inTurn(order.toSpliced(at, 2, second, first), columns);
  return shift(order, traded) <= shift(order, kept) ? traded : kept;
};

export const moveTileInOrder = <T extends DashboardTile>(
  given: readonly T[],
  columns: number,
  { tile: id, index }: { tile: string; index: number },
): readonly T[] =>
  editTile(given, columns, id, (tiles, tile, count) => {
    let order = readingOrder(tiles);
    let at = order.indexOf(tile);
    const to = Math.min(order.length - 1, Math.max(0, index));
    while (at !== to) {
      const next = at + Math.sign(to - at);
      order = swapInOrder(order, Math.min(at, next), count);
      at = next;
    }
    return inListOrder(tiles, order);
  });

export const stepTile = <T extends DashboardTile>(
  given: readonly T[],
  columns: number,
  { tile: id, x, y }: { tile: string; x: TileStep; y: TileStep },
): readonly T[] =>
  editTile(given, columns, id, (tiles, tile, count) => {
    if (x !== 0) {
      const edge = x > 0 ? tile.x + tile.width : tile.x;
      const neighbor = tiles.find(
        (other) =>
          other.y === tile.y && (x > 0 ? other.x === edge : other.x + other.width === edge),
      );
      if (!neighbor) return moveTile(tiles, count, { tile: id, x: tile.x + x, y: tile.y });
      const pair = x > 0 ? trade(tile, neighbor, count) : trade(neighbor, tile, count);
      const order = readingOrder(
        tiles.map((entry) => pair.find((moved) => moved.id === entry.id) ?? entry),
      );
      return inListOrder(tiles, stackDown(order, count));
    }
    const reach = y < 0 ? tile.y : y * tileRows(tiles);
    for (let rows = 1; rows <= reach; rows++) {
      const next = moveTile(tiles, count, { tile: id, x: tile.x, y: tile.y + y * rows });
      const isWrongWay = y < 0 && next.find((entry) => entry.id === id)!.y > tile.y;
      if (next !== tiles && !isWrongWay) return next;
    }
    return tiles;
  });

export const findTilePlace = (
  given: readonly DashboardTile[],
  columns: number,
  size: Pick<TilePlace, "width" | "height">,
): TilePlace => {
  const count = columnCount(columns);
  const tiles = settleTiles(given, count);
  const { width, height } = fitted({ id: "", label: "", x: 0, y: 0, ...size }, count);
  const isFree = (x: number, y: number) =>
    tiles.every(
      (tile) =>
        x >= tile.x + tile.width ||
        x + width <= tile.x ||
        y >= tile.y + tile.height ||
        y + height <= tile.y,
    );
  const rows = tileRows(tiles);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x <= count - width; x++) if (isFree(x, y)) return { x, y, width, height };
  return { x: 0, y: rows, width, height };
};

export const stepTileSize = <T extends DashboardTile>(
  given: readonly T[],
  columns: number,
  { tile: id, width, height }: { tile: string; width: TileStep; height: TileStep },
): readonly T[] =>
  editTile(given, columns, id, (tiles, tile, count) =>
    resizeTile(tiles, count, {
      tile: id,
      width: tile.width + width,
      height: tile.height + height,
    }),
  );

const samePlaces = (one: readonly DashboardTile[], other: readonly DashboardTile[]) => {
  const places = new Map(other.map((tile) => [tile.id, tile]));
  return (
    one.length === places.size &&
    one.every((tile) => places.has(tile.id) && samePlace(tile, places.get(tile.id)!))
  );
};

export const repeatTileEdit = <T extends DashboardTile>(
  tiles: readonly T[],
  columns: number,
  { type, tile: id, before }: DashboardChange<never>,
  after: readonly DashboardTile[],
  isStacked: boolean,
): readonly T[] => {
  const goal = after.find((tile) => tile.id === id);
  if (type === "remove" || !goal) return removeTile(tiles, columns, { tile: id });
  if (samePlaces(tiles, before)) return inListOrder(tiles, after as readonly T[]);
  const { x, y, width, height } = goal;
  if (type === "resize") return resizeTile(tiles, columns, { tile: id, width, height });
  if (!isStacked) {
    const place = (list: readonly T[]) => list.find((tile) => tile.id === id);
    const isDown = y > (place(tiles)?.y ?? y);
    const last = isDown ? tileRows(tiles) : y;
    for (let row = y; row <= last; row++) {
      const next = moveTile(tiles, columns, { tile: id, x, y: row });
      if (row === last || !isDown || place(next)!.y >= y) return next;
    }
    return tiles;
  }
  const index = readingOrder(after).findIndex((tile) => tile.id === id);
  return moveTileInOrder(tiles, columns, { tile: id, index });
};
