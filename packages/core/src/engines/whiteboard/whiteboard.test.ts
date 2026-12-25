import { describe, expect, test } from "vitest";
import {
  applyWhiteboardChange,
  compareWhiteboards,
  createWhiteboardHistory,
  editWhiteboard,
  undoWhiteboardChange,
  whiteboardStack,
  type NewWhiteboardObject,
  type WhiteboardBox,
  type WhiteboardChange,
  type WhiteboardEnds,
  type WhiteboardContent,
  type WhiteboardEdit,
} from "./index.ts";

interface Note extends WhiteboardBox {
  text?: string;
  color?: string;
}

type Item = Note | WhiteboardEnds;
type Board = WhiteboardContent<Item>;

const note = (id: string, more: Partial<Note> = {}): NewWhiteboardObject<Item> => ({
  id,
  kind: "note",
  x: 0,
  y: 0,
  width: 100,
  height: 80,
  ...more,
});

const line = (id: string, from: string, to: string): NewWhiteboardObject<Item> => ({
  id,
  kind: "connector",
  from: { object: from, x: 0, y: 0 },
  to: { object: to, x: 0, y: 0 },
});

const edit = (board: Board, edits: WhiteboardEdit<Item> | WhiteboardEdit<Item>[]) => {
  const result = editWhiteboard(board, edits);
  if ("problem" in result) throw new Error(result.problem);
  return result;
};

const boardOf = (...objects: NewWhiteboardObject<Item>[]) =>
  edit({ version: 1, objects: [] }, { type: "add", objects }).board;

const undo = (board: Board, change: WhiteboardChange<Item>) => {
  const result = undoWhiteboardChange(board, change);
  return "problem" in result ? board : result.board;
};

const find = <T extends Item = Note>(board: Board, id: string) =>
  board.objects.find((object) => object.id === id) as T;

const stackOf = (board: Board) => whiteboardStack(board).map(({ id }) => id);

const send = (change: WhiteboardChange<Item>) =>
  JSON.parse(JSON.stringify(change)) as WhiteboardChange<Item>;

const board = boardOf(note("a", { color: "yellow" }), note("b", { x: 200 }), note("c", { x: 400 }));

describe("changes from two people", () => {
  test("changes to different fields of one object end the same in either order", () => {
    const mine = send(
      edit(board, { type: "change", ids: ["a"], fields: { color: "blue" } }).change,
    );
    const theirs = send(edit(board, { type: "move", ids: ["a"], by: { x: 5, y: 9 } }).change);
    const one = applyWhiteboardChange(applyWhiteboardChange(board, mine), theirs);
    const other = applyWhiteboardChange(applyWhiteboardChange(board, theirs), mine);
    expect(one).toEqual(other);
    expect(find(one, "a")).toMatchObject({ color: "blue", x: 5, y: 9 });
  });

  test("a change names only the fields it changes, and a place is one field", () => {
    const { change } = edit(board, { type: "move", ids: ["a"], by: { x: 5, y: 0 } });
    expect(change.objects).toEqual([
      { type: "changed", id: "a", before: { x: 0, y: 0 }, after: { x: 5, y: 0 } },
    ]);
  });

  test("a field that is taken away is gone after the change was sent", () => {
    const { change } = edit(board, { type: "change", ids: ["a"], fields: { color: undefined } });
    expect(find(applyWhiteboardChange(board, send(change)), "a")).not.toHaveProperty("color");
  });

  test("a change to an object that someone removed does nothing", () => {
    const { change } = edit(board, { type: "change", ids: ["a"], fields: { text: "Hi" } });
    const removed = edit(board, { type: "remove", ids: ["a"] }).board;
    expect(applyWhiteboardChange(removed, change)).toEqual(removed);
  });

  test("objects added on top at the same time stack the same for both", () => {
    const mine = edit(board, { type: "add", objects: [note("m")] }).change;
    const theirs = edit(board, { type: "add", objects: [note("t")] }).change;
    const one = applyWhiteboardChange(applyWhiteboardChange(board, mine), theirs);
    const other = applyWhiteboardChange(applyWhiteboardChange(board, theirs), mine);
    expect(stackOf(one)).toEqual(["a", "b", "c", "m", "t"]);
    expect(stackOf(other)).toEqual(stackOf(one));
    const between = edit(one, { type: "arrange", ids: ["m"], layer: "forward" }).board;
    expect(stackOf(between)).toEqual(["a", "b", "c", "t", "m"]);
    const back = edit(one, { type: "arrange", ids: ["t"], layer: "backward" }).board;
    expect(stackOf(back)).toEqual(["a", "b", "c", "t", "m"]);
    const past = edit(one, { type: "arrange", ids: ["c"], layer: "forward" }).board;
    expect(stackOf(past)).toEqual(["a", "b", "m", "t", "c"]);
  });

  test("kinds and fields that this version does not know stay through an edit", () => {
    const later = Object.assign(note("z", { kind: "hologram" }), { depth: { near: 1 } });
    const known = edit(board, { type: "add", objects: [later] }).board;
    const moved = edit(known, { type: "move", ids: ["z"], by: { x: 1, y: 1 } }).board;
    expect(find(moved, "z")).toMatchObject({ kind: "hologram", depth: { near: 1 }, x: 1 });
  });
});

describe("undo", () => {
  test("it gives back what I changed and keeps what someone else changed since", () => {
    const mine = edit(board, { type: "change", ids: ["a"], fields: { color: "blue" } });
    const moved = edit(mine.board, { type: "move", ids: ["a"], by: { x: 5, y: 9 } }).board;
    expect(find(undo(moved, mine.change), "a")).toMatchObject({ color: "yellow", x: 5, y: 9 });
    const theirs = edit(mine.board, { type: "change", ids: ["a"], fields: { color: "red" } }).board;
    expect(undo(theirs, mine.change)).toBe(theirs);
  });

  test("an object I added stays when someone else changed it or uses it", () => {
    const mine = edit(board, { type: "add", objects: [note("m"), note("n")] });
    const changed = edit(mine.board, { type: "change", ids: ["m"], fields: { text: "Hi" } }).board;
    expect(stackOf(undo(changed, mine.change))).toEqual(["a", "b", "c", "m"]);
    const linked = edit(mine.board, { type: "add", objects: [line("l", "a", "n")] }).board;
    expect(stackOf(undo(linked, mine.change))).toEqual(["a", "b", "c", "n", "l"]);
    expect(stackOf(undo(mine.board, mine.change))).toEqual(["a", "b", "c"]);
  });

  test("a removed frame comes back with what was in it and its connectors", () => {
    const full = boardOf(note("frame"), note("in", { parent: "frame" }), note("out"), {
      ...line("l", "in", "out"),
    });
    const removed = edit(full, { type: "remove", ids: ["frame"] });
    expect(stackOf(removed.board)).toEqual(["out", "l"]);
    expect(find<WhiteboardEnds>(removed.board, "l").from).toEqual({ x: 50, y: 40 });
    const other = edit(full, { type: "add", objects: [note("n")] }).board;
    expect(find(edit(other, { type: "remove", ids: ["n"] }).board, "l")).toBe(find(other, "l"));
    const back = undoWhiteboardChange(removed.board, removed.change);
    if ("problem" in back) throw new Error(back.problem);
    expect(whiteboardStack(back.board)).toEqual(whiteboardStack(full));
    expect(whiteboardStack(undo(back.board, back.change))).toEqual(whiteboardStack(removed.board));
  });

  test("taking an object back out of a frame leaves alone where someone else put it since", () => {
    const frames = boardOf(note("a"), note("f"), note("g"), note("g1", { parent: "g" }));
    const mine = edit(frames, { type: "put", ids: ["a"], parent: "f" });
    const theirs = edit(mine.board, { type: "put", ids: ["a"], parent: "g" }).board;
    expect(undo(theirs, mine.change)).toBe(theirs);
    const empty = boardOf(note("b"), note("a"), note("f"), note("g"));
    const first = edit(empty, { type: "put", ids: ["a"], parent: "f" });
    const second = edit(first.board, { type: "put", ids: ["a"], parent: "g" }).board;
    expect(undo(second, first.change)).toBe(second);
  });

  test("it does not put an object into a frame that someone put into that object", () => {
    const nested = boardOf(note("b"), note("a", { parent: "b" }));
    const mine = edit(nested, { type: "put", ids: ["a"] });
    const theirs = edit(mine.board, { type: "put", ids: ["b"], parent: "a" }).board;
    const undone = undo(theirs, mine.change);
    expect(stackOf(undone)).toEqual(["a", "b"]);
    expect(find(undone, "a")).not.toHaveProperty("parent");
  });

  test("the history undoes a series as one step, and does it again", () => {
    let time = 0;
    const history = createWhiteboardHistory<Item>(() => time);
    let now = board;
    for (const text of ["H", "Hi"]) {
      const { board: next, change } = edit(now, { type: "change", ids: ["a"], fields: { text } });
      history.record(now, next, change, "text a");
      now = next;
      time += 100;
    }
    const step = (way: "undo" | "redo") =>
      history.step(way, now, (next) => {
        now = next;
        return true;
      });
    expect(step("undo")).toBe(true);
    expect(now).toEqual(board);
    expect(history.has("undo")).toBe(false);
    expect(step("redo")).toBe(true);
    expect(find(now, "a").text).toBe("Hi");
  });
});

describe("frames and order", () => {
  const framed = boardOf(note("f"), note("g"), note("x", { parent: "f" }), note("y"));

  test("what is in a frame lies right above it and moves with it once", () => {
    expect(stackOf(framed)).toEqual(["f", "x", "g", "y"]);
    const moved = edit(framed, { type: "move", ids: ["f", "x"], by: { x: 10, y: 0 } }).board;
    expect(find(moved, "x").x).toBe(10);
  });

  test("objects go into a frame on top, together with what they hold", () => {
    const put = edit(framed, { type: "put", ids: ["y", "f", "x"], parent: "g" }).board;
    expect(stackOf(put)).toEqual(["g", "f", "x", "y"]);
    expect(find(put, "x").parent).toBe("f");
    expect(editWhiteboard(framed, { type: "put", ids: ["f"], parent: "x" })).toEqual({
      problem: "loop",
    });
  });

  test("two people who put frames into each other lose neither", () => {
    const one = edit(framed, { type: "put", ids: ["f"], parent: "g" }).change;
    const other = edit(framed, { type: "put", ids: ["g"], parent: "f" }).change;
    const both = applyWhiteboardChange(applyWhiteboardChange(framed, one), other);
    expect(stackOf(both).toSorted()).toEqual(["f", "g", "x", "y"]);
    const settled = edit(both, { type: "put", ids: ["f"], parent: "y" }).board;
    expect(stackOf(settled)).toEqual(["g", "y", "f", "x"]);
    expect(find(settled, "g")).not.toHaveProperty("parent");
  });

  test("an object whose frame is gone is on the board itself", () => {
    const orphan: Board = { version: 1, objects: framed.objects.filter(({ id }) => id !== "f") };
    expect(stackOf(orphan).toSorted()).toEqual(["g", "x", "y"]);
  });

  test.each([
    ["front", ["b", "d", "a", "c"]],
    ["back", ["a", "c", "b", "d"]],
    ["forward", ["b", "d", "a", "c"]],
    ["backward", ["a", "c", "b", "d"]],
  ] as const)("arranging two objects to the %s keeps them in order", (layer, order) => {
    const four = boardOf(note("a"), note("b"), note("c"), note("d"));
    expect(stackOf(edit(four, { type: "arrange", ids: ["a", "c"], layer }).board)).toEqual(order);
  });

  test("an order that another app made up does not stop an edit", () => {
    const odd: Board = { version: 1, objects: [{ ...find(board, "a"), order: "1" }] };
    const added = edit(odd, { type: "add", objects: [note("n")] }).board;
    expect(stackOf(added)).toEqual(["a", "n"]);
  });

  test("an object already in front stays as it is", () => {
    expect(editWhiteboard(board, { type: "arrange", ids: ["c"], layer: "front" })).toEqual({
      problem: "no-change",
    });
  });
});

test("connectors follow what they are attached to, and move their loose ends", () => {
  const loose: NewWhiteboardObject<Item> = {
    id: "l",
    kind: "connector",
    from: { object: "a", x: 0, y: 0 },
    to: { x: 300, y: 300 },
  };
  const linked = edit(board, { type: "add", objects: [loose] }).board;
  const moved = edit(linked, { type: "move", ids: ["a", "l"], by: { x: 10, y: 10 } }).board;
  expect(find<WhiteboardEnds>(moved, "l")).toMatchObject({
    from: { object: "a", x: 0, y: 0 },
    to: { x: 310, y: 310 },
  });
});

test("a connector ends at the edge of an object that is removed", () => {
  const joined: NewWhiteboardObject<Item> = {
    id: "l",
    kind: "connector",
    from: { x: 150, y: 40 },
    to: { object: "a", x: 0, y: 0 },
  };
  const linked = edit(board, { type: "add", objects: [joined] }).board;
  const { board: left } = edit(linked, { type: "remove", ids: ["a"] });
  expect(find<WhiteboardEnds>(left, "l").to).toEqual({ x: 100, y: 40 });
});

test("an edit that cannot be made changes nothing and says why", () => {
  const problemOf = (edits: WhiteboardEdit<Item>) => editWhiteboard(board, edits);
  expect(problemOf({ type: "add", objects: [note("a")] })).toEqual({ problem: "used-id" });
  expect(problemOf({ type: "add", objects: [note("n", { parent: "gone" })] })).toEqual({
    problem: "missing-object",
  });
  expect(
    problemOf({ type: "add", objects: [note("n", { parent: "m" }), note("m", { parent: "n" })] }),
  ).toEqual({ problem: "loop" });
  expect(problemOf({ type: "remove", ids: ["gone"] })).toEqual({ problem: "missing-object" });
  expect(compareWhiteboards(board, { ...board }).objects).toEqual([]);
});
