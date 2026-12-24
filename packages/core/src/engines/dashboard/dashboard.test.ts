import { describe, expect, test } from "vitest";
import {
  findTilePlace,
  moveTile,
  moveTileInOrder,
  readingOrder,
  removeTile,
  repeatTileEdit,
  resizeTile,
  returnTile,
  settleTiles,
  stackedTops,
  stepTile,
  stepTileSize,
  type DashboardTile,
} from "./index.ts";

const tile = (id: string, x: number, y: number, width: number, height: number): DashboardTile => ({
  id,
  label: id,
  x,
  y,
  width,
  height,
});

const drawn = (tiles: readonly DashboardTile[]) =>
  Object.fromEntries(tiles.map(({ id, x, y, width, height }) => [id, [x, y, width, height]]));

const order = (tiles: readonly DashboardTile[]) => readingOrder(tiles).map(({ id }) => id);

const row = [tile("a", 0, 0, 4, 2), tile("b", 4, 0, 4, 2), tile("c", 8, 0, 4, 2)];

const page = [...row, tile("wide", 0, 2, 12, 4), tile("d", 0, 6, 6, 2), tile("e", 6, 6, 6, 2)];

const problems = (tiles: readonly DashboardTile[], columns: number) =>
  tiles.flatMap((one, index) => {
    const isInside =
      Number.isInteger(one.x + one.y + one.width + one.height) &&
      one.x >= 0 &&
      one.y >= 0 &&
      one.width > 0 &&
      one.height > 0 &&
      one.x + one.width <= columns;
    const shares = (other: DashboardTile) =>
      one.x < other.x + other.width && other.x < one.x + one.width;
    const overlaps = tiles
      .slice(index + 1)
      .some(
        (other) => shares(other) && one.y < other.y + other.height && other.y < one.y + one.height,
      );
    const isHeld =
      one.y === 0 || tiles.some((other) => shares(other) && other.y + other.height === one.y);
    return [
      ...(isInside ? [] : [`${one.id} is outside`]),
      ...(overlaps ? [`${one.id} overlaps`] : []),
      ...(isHeld ? [] : [`${one.id} has a gap above it`]),
    ];
  });

const random = (seed: number) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};

const scattered = (next: () => number, columns: number) =>
  Array.from({ length: 2 + Math.floor(next() * 12) }, (_, index) =>
    tile(
      String(index),
      Math.floor(next() * (columns + 2)) - 1,
      Math.floor(next() * 12),
      Math.floor(next() * (columns + 2)),
      Math.floor(next() * 5),
    ),
  );

describe("settling", () => {
  test("keeps a layout that is already right, as the same list", () => {
    expect(settleTiles(page, 12)).toBe(page);
  });

  test("closes gaps upwards and pushes the later of two overlapping tiles down", () => {
    const tiles = [tile("late", 0, 9, 4, 2), tile("a", 0, 3, 6, 2), tile("b", 3, 4, 6, 2)];
    expect(drawn(settleTiles(tiles, 12))).toEqual({
      a: [0, 0, 6, 2],
      b: [3, 2, 6, 2],
      late: [0, 2 + 2, 4, 2],
    });
  });

  test("repairs places and sizes that make no sense", () => {
    const tiles = [
      tile("nan", Number.NaN, -3, 0, Number.NaN),
      tile("wide", 4, 1, 40, 2),
      tile("part", 1.6, 2, 2.4, 1.2),
      { ...tile("limits", 0, 9, 2, 9), minWidth: 30, maxHeight: 0 },
    ];
    expect(drawn(settleTiles(tiles, 6))).toEqual({
      nan: [0, 0, 1, 1],
      wide: [0, 1, 6, 2],
      part: [2, 3, 2, 1],
      limits: [0, 4, 6, 1],
    });
    expect(settleTiles([tile("one", 5, 0, 3, 1)], Number.NaN)[0]!.x).toBe(5);
    expect(settleTiles([tile("one", 5, 0, 3, 1)], -4)[0]).toMatchObject({ x: 0, width: 1 });
  });

  test("gives a repeated id its own name and keeps the tile", () => {
    const tiles = [tile("a", 0, 0, 2, 1), tile("a", 2, 0, 2, 1), tile("a-2", 4, 0, 2, 1)];
    expect(settleTiles(tiles, 12).map(({ id }) => id)).toEqual(["a", "a-3", "a-2"]);
  });
});

describe("moving", () => {
  test("a tile pushes down the ones in its way, and the rest stay", () => {
    expect(drawn(moveTile(page, 12, { tile: "d", x: 4, y: 0 }))).toEqual({
      a: [0, 0, 4, 2],
      d: [4, 0, 6, 2],
      b: [4, 2, 4, 2],
      c: [8, 2, 4, 2],
      wide: [0, 4, 12, 4],
      e: [6, 8, 6, 2],
    });
  });

  test("a tile dropped past the middle of the one below goes under it", () => {
    const tiles = [tile("a", 0, 0, 12, 2), tile("b", 0, 2, 12, 4)];
    expect(order(moveTile(tiles, 12, { tile: "a", x: 0, y: 2 }))).toEqual(["a", "b"]);
    expect(order(moveTile(tiles, 12, { tile: "a", x: 0, y: 3 }))).toEqual(["b", "a"]);
    expect(order(moveTile(tiles, 12, { tile: "b", x: 0, y: 1 }))).toEqual(["b", "a"]);
  });

  test("a place outside the grid is the nearest one inside it", () => {
    expect(drawn(moveTile(row, 12, { tile: "a", x: 99, y: -5 }))["a"]).toEqual([8, 0, 4, 2]);
  });

  test("a move that changes nothing gives back the same list", () => {
    expect(moveTile(page, 12, { tile: "a", x: 0, y: 0 })).toBe(page);
    expect(moveTile(page, 12, { tile: "gone", x: 0, y: 0 })).toBe(page);
  });

  test("a step up or down passes the tile there, however tall", () => {
    const up = stepTile(page, 12, { tile: "d", x: 0, y: -1 });
    expect(order(up)).toEqual(["a", "b", "c", "d", "wide", "e"]);
    expect(order(stepTile(up, 12, { tile: "d", x: 0, y: 1 }))).toEqual(order(page));
    expect(stepTile(page, 12, { tile: "e", x: 0, y: 1 })).toBe(page);
  });

  test("a step down passes a tile that rises into its place", () => {
    const tiles = [
      tile("a", 4, 0, 8, 1),
      tile("b", 5, 1, 1, 3),
      tile("c", 6, 5, 5, 1),
      tile("d", 2, 4, 10, 1),
      tile("e", 1, 6, 9, 2),
    ];
    const next = stepTile(tiles, 12, { tile: "d", x: 0, y: 1 });
    expect(order(next)).toEqual(["a", "b", "c", "d", "e"]);
  });

  test("a step up never takes the tile down", () => {
    const tiles = [
      tile("a", 1, 8, 3, 4),
      tile("b", 6, 8, 3, 3),
      tile("c", 3, 4, 8, 4),
      tile("d", 1, 0, 3, 4),
      tile("e", 5, 0, 1, 4),
      tile("f", 4, 11, 7, 1),
      tile("g", 3, 12, 2, 2),
      tile("h", 4, 14, 8, 2),
      tile("i", 6, 12, 6, 1),
    ];
    for (const { id, y } of tiles)
      expect(
        stepTile(tiles, 12, { tile: id, x: 0, y: -1 }).find((entry) => entry.id === id)!.y,
      ).toBeLessThanOrEqual(y);
  });

  test("a move down is made again after another tile arrives", () => {
    const before = [tile("tall", 0, 0, 6, 4), tile("short", 0, 4, 6, 2), tile("other", 6, 0, 6, 2)];
    const after = stepTile(before, 12, { tile: "tall", x: 0, y: 1 });
    const arrived = [...before, tile("new", 6, 2, 6, 2)];
    const made = { type: "move", tile: "tall", before: before as never } as const;
    expect(drawn(repeatTileEdit(arrived, 12, made, after, false))).toEqual({
      ...drawn(after),
      new: [6, 2, 6, 2],
    });
  });

  test("a step sideways trades places with a neighbor, or takes one free column", () => {
    const traded = stepTile(page, 12, { tile: "a", x: 1, y: 0 });
    expect(order(traded)).toEqual(["b", "a", "c", "wide", "d", "e"]);
    expect(stepTile(traded, 12, { tile: "a", x: -1, y: 0 })).toEqual(page);
    const alone = [tile("a", 0, 0, 4, 2)];
    expect(drawn(stepTile(alone, 12, { tile: "a", x: 1, y: 0 }))["a"]).toEqual([1, 0, 4, 2]);
    expect(stepTile(alone, 12, { tile: "a", x: -1, y: 0 })).toBe(alone);
  });
});

describe("moving in one column", () => {
  test("tiles of one size trade places and leave the wide layout as it was", () => {
    const next = moveTileInOrder(page, 12, { tile: "c", index: 0 });
    expect(order(next)).toEqual(["c", "a", "b", "wide", "d", "e"]);
    expect(drawn(next)).toMatchObject({ c: [0, 0, 4, 2], a: [4, 0, 4, 2], b: [8, 0, 4, 2] });
    expect(next.slice(3)).toEqual(page.slice(3));
  });

  test("tiles of other sizes keep their size, and what comes before them stays", () => {
    const next = moveTileInOrder(page, 12, { tile: "wide", index: 2 });
    expect(order(next)).toEqual(["a", "b", "wide", "c", "d", "e"]);
    expect(next.slice(0, 2)).toEqual(page.slice(0, 2));
    expect(next.map(({ width, height }) => [width, height])).toEqual(
      page.map(({ width, height }) => [width, height]),
    );
  });
});

describe("resizing and removing", () => {
  test("a wider tile pushes its neighbor down, and a narrower one lets it back", () => {
    const wider = resizeTile(row, 12, { tile: "a", width: 6, height: 2 });
    expect(drawn(wider)).toEqual({ a: [0, 0, 6, 2], b: [4, 2, 4, 2], c: [8, 0, 4, 2] });
    expect(resizeTile(wider, 12, { tile: "a", width: 4, height: 2 })).toEqual(row);
  });

  test("a tile at the end grows towards the start", () => {
    expect(drawn(stepTileSize(row, 12, { tile: "c", width: 1, height: 0 }))["c"]).toEqual([
      7, 0, 5, 2,
    ]);
  });

  test("a size stays within the tile's own limits", () => {
    const tiles = [{ ...tile("a", 0, 0, 3, 3), minWidth: 3, maxWidth: 4, minHeight: 2 }];
    expect(stepTileSize(tiles, 12, { tile: "a", width: -1, height: 0 })).toBe(tiles);
    expect(resizeTile(tiles, 12, { tile: "a", width: 9, height: 0 })[0]).toMatchObject({
      width: 4,
      height: 2,
    });
  });

  test("removing a tile closes the gap", () => {
    expect(drawn(removeTile(page, 12, { tile: "wide" }))).toMatchObject({
      d: [0, 2, 6, 2],
      e: [6, 2, 6, 2],
    });
  });
});

describe("finding a place", () => {
  test("takes the first gap that is large enough, or the end", () => {
    const tiles = [tile("a", 0, 0, 8, 4), tile("b", 8, 0, 4, 2), tile("c", 0, 4, 12, 1)];
    expect(findTilePlace(tiles, 12, { width: 3, height: 2 })).toMatchObject({ x: 8, y: 2 });
    expect(findTilePlace(tiles, 12, { width: 5, height: 2 })).toMatchObject({ x: 0, y: 5 });
    expect(findTilePlace([], 4, { width: 9, height: 2 })).toEqual({
      x: 0,
      y: 0,
      width: 4,
      height: 2,
    });
  });
});

test("the one-column order puts each tile under the one before", () => {
  expect([...stackedTops(page)]).toEqual([
    ["a", 0],
    ["b", 2],
    ["c", 4],
    ["wide", 6],
    ["d", 10],
    ["e", 12],
  ]);
});

test("no edit of any layout makes an overlap, a gap or a tile outside the grid", () => {
  const next = random(7);
  for (let round = 0; round < 400; round++) {
    const columns = 1 + Math.floor(next() * 12);
    const tiles = settleTiles(scattered(next, columns), columns);
    const { id } = tiles[Math.floor(next() * tiles.length)]!;
    const index = Math.floor(next() * tiles.length);
    const [x, y] = [Math.floor(next() * columns), Math.floor(next() * 14)];
    const direction = next() < 0.5 ? -1 : 1;
    const reordered = moveTileInOrder(tiles, columns, { tile: id, index });
    const results = [
      tiles,
      reordered,
      moveTile(tiles, columns, { tile: id, x, y }),
      resizeTile(tiles, columns, { tile: id, width: x, height: y }),
      stepTile(tiles, columns, { tile: id, x: direction, y: 0 }),
      stepTile(tiles, columns, { tile: id, x: 0, y: direction }),
      removeTile(tiles, columns, { tile: id }),
    ];
    for (const result of results) {
      expect(problems(result, columns)).toEqual([]);
      expect(settleTiles(result, columns)).toBe(result);
    }
    expect(order(reordered)).toEqual(
      order(tiles)
        .filter((entry) => entry !== id)
        .toSpliced(index, 0, id),
    );
    const place = findTilePlace(tiles, columns, { width: x, height: 1 + (y % 4) });
    const added = [...tiles, { ...place, id: "new", label: "new" }];
    expect(settleTiles(added, columns)).toBe(added);
  }
});

describe("undoing one change", () => {
  const before = [tile("a", 0, 0, 6, 4), tile("b", 0, 4, 6, 2), tile("c", 6, 0, 6, 3)];

  test.each([
    ["a move down", "a", moveTile(before, 12, { tile: "a", x: 0, y: 4 })],
    ["a move up", "b", moveTile(before, 12, { tile: "b", x: 0, y: 0 })],
    ["a move aside", "a", moveTile(before, 12, { tile: "a", x: 6, y: 0 })],
    ["a resize", "a", resizeTile(before, 12, { tile: "a", width: 12, height: 5 })],
    ["a removal", "a", removeTile(before, 12, { tile: "a" })],
  ])("puts everything back after %s", (_, id, after) => {
    expect(drawn(after)).not.toEqual(drawn(before));
    expect(drawn(returnTile(after, 12, { tile: id, before }))).toEqual(drawn(before));
  });

  test("keeps what changed since", () => {
    const removed = removeTile(before, 12, { tile: "a" });
    const since = resizeTile(removed, 12, { tile: "c", width: 6, height: 5 }).map((entry) => ({
      ...entry,
      label: "New",
    }));
    const undone = returnTile([...since, tile("d", 0, 9, 6, 1)], 12, { tile: "a", before });
    expect(drawn(undone)).toEqual({
      a: [0, 0, 6, 4],
      b: [0, 4, 6, 2],
      c: [6, 0, 6, 5],
      d: [0, 6, 6, 1],
    });
    expect(undone.find(({ id }) => id === "c")!.label).toBe("New");
  });
});
