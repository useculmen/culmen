import { expect, test } from "vitest";
import {
  changedPart,
  compareWhiteboards,
  itemTextSize,
  nextItem,
  scaledArea,
  snapToItems,
  whiteboardChildren,
  whiteboardReadingOrder,
  type WhiteboardBoxItem,
  type WhiteboardContent,
} from "./index.ts";

const note = (id: string, x: number, y: number, more: Partial<WhiteboardBoxItem> = {}) =>
  ({ id, kind: "note", order: "a0", x, y, width: 100, height: 100, ...more }) as WhiteboardBoxItem;

const boardOf = (...objects: WhiteboardBoxItem[]): WhiteboardContent<WhiteboardBoxItem> => ({
  version: 1,
  objects,
});

test("reading goes along rows, and into a frame before what follows it", () => {
  const board = boardOf(
    note("below", 0, 300),
    note("right", 400, 10),
    note("inside", 40, 20, { parent: "frame" }),
    note("frame", 0, 30, { kind: "frame", width: 300 }),
  );
  const ids = whiteboardReadingOrder(whiteboardChildren(board)).map(({ id }) => id);
  expect(ids).toEqual(["frame", "inside", "right", "below"]);
});

test("an arrow key prefers what is straight ahead over what is a little nearer", () => {
  const from = note("from", 0, 0);
  const items = [from, note("aside", 120, 100), note("ahead", 200, 0), note("behind", -200, 0)];
  expect(nextItem(items, from, "right")?.id).toBe("ahead");
  expect(nextItem(items, from, "left")?.id).toBe("behind");
  expect(nextItem(items, from, "up")).toBeUndefined();
});

test("an area snaps to the nearest line within reach, with a guide through both", () => {
  const other = { x: 0, y: 0, width: 100, height: 100 };
  expect(snapToItems({ x: 4, y: 200, width: 60, height: 60 }, [other], 6)).toEqual({
    x: -4,
    y: 0,
    guides: [{ x1: 0, y1: 0, x2: 0, y2: 260 }],
  });
  expect(snapToItems({ x: 10, y: 200, width: 60, height: 60 }, [other], 6).guides).toEqual([]);
  expect(snapToItems({ x: 4, y: 200, width: 60, height: 60 }, [other], 6, { x: [1] }).x).toBe(0);
});

test("resizing a selection keeps the places of its parts in proportion", () => {
  const from = { x: 0, y: 0, width: 200, height: 100 };
  const to = { x: 100, y: 0, width: 100, height: 200 };
  expect(scaledArea({ x: 100, y: 50, width: 100, height: 50 }, from, to)).toEqual({
    x: 150,
    y: 100,
    width: 50,
    height: 100,
  });
});

const sizeOf = (text: string) => itemTextSize(note("a", 0, 0, { text, width: 184, height: 184 }));

test("an area without a size can be resized", () => {
  const point = { x: 10, y: 20, width: 0, height: 0 };
  expect(scaledArea(point, point, { x: 10, y: 20, width: 80, height: 40 })).toEqual({
    x: 10,
    y: 20,
    width: 1,
    height: 1,
  });
});

test("long text and long words get smaller text", () => {
  expect(sizeOf("Short")).toBe(24);
  expect(sizeOf("A few more words that fill this note up, line after line")).toBeLessThan(24);
  expect(sizeOf("Internationalization")).toBeLessThan(sizeOf("Short"));
  expect(sizeOf("word ".repeat(200))).toBe(10);
});

test("a change is about only the fields it changed", () => {
  const before = boardOf(note("a", 0, 0), note("b", 200, 0));
  const change = compareWhiteboards(before, boardOf(note("a", 10, 0), note("b", 200, 0)));
  const part = (board: WhiteboardContent<WhiteboardBoxItem>) => changedPart(board, change);
  expect(part(boardOf(note("a", 0, 0, { text: "New" })))).toEqual(part(before));
  expect(part(boardOf(note("a", 5, 0)))).not.toEqual(part(before));
  expect(part(boardOf(note("b", 0, 0)))).not.toEqual(part(before));
});

test("the arrow keys reach every object that shares a middle", () => {
  const frame = note("frame", 0, 0, { kind: "frame", width: 300, height: 300 });
  const items = [frame, note("middle", 100, 100, { parent: "frame" }), note("next", 400, 100)];
  expect(nextItem(items, frame, "right")?.id).toBe("middle");
  expect(nextItem(items, items[1]!, "right")?.id).toBe("next");
  expect(nextItem(items, items[1]!, "left")?.id).toBe("frame");
});
