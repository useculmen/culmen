import { expect, test } from "vitest";
import type { WhiteboardContent, WhiteboardItem } from "./contract.ts";
import { copyWhiteboardItems, newWhiteboardItems, readWhiteboardItems } from "./copy.ts";

const note = (id: string, more: object = {}): WhiteboardItem =>
  ({
    id,
    kind: "note",
    order: "a0",
    x: 0,
    y: 0,
    width: 100,
    height: 80,
    ...more,
  }) as WhiteboardItem;

const read = (...objects: unknown[]) =>
  readWhiteboardItems(JSON.stringify({ version: 1, objects }));

const board: WhiteboardContent<WhiteboardItem> = {
  version: 1,
  objects: [
    note("f", { kind: "frame", width: 400, height: 300 }),
    note("a", { parent: "f", group: "g", x: 20 }),
    note("b", { group: "g", order: "a1", x: 600 }),
    note("c", { group: "g", order: "a2", x: 900 }),
    {
      id: "l",
      kind: "connector",
      order: "a3",
      from: { object: "a", x: 70, y: 40 },
      to: { object: "b", x: 650, y: 40 },
    },
  ],
};

test("a copy stands on its own: frames bring what is in them, and lines let go of the rest", () => {
  const copied = copyWhiteboardItems(board, ["f", "l"]);
  expect(copied.map(({ id }) => id)).toEqual(["f", "a", "l"]);
  expect(copied[2]).toMatchObject({ from: { object: "a" }, to: { x: 600, y: 40 } });
  expect(copied[2]).not.toHaveProperty("to.object");
  expect(copyWhiteboardItems(board, ["a"])[0]).not.toHaveProperty("parent");
});

test("a pasted copy gets its own ids, frames and groups", () => {
  let count = 0;
  const newId = () => `n${(count += 1)}`;
  const items = copyWhiteboardItems(board, ["f", "b", "l"]);
  const made = newWhiteboardItems(items, { x: 10, y: 5 }, newId);
  const [frame, a, b, line] = made;
  expect(new Set(made.map(({ id }) => id)).size).toBe(4);
  expect(frame).toMatchObject({ x: 10, y: 5 });
  expect(a).toMatchObject({ parent: frame!.id, x: 30 });
  expect(a!.group).toBe(b!.group);
  expect(a!.group).not.toBe("g");
  expect(line).toMatchObject({ from: { object: a!.id }, to: { object: b!.id } });
  expect(newWhiteboardItems([note("")], { x: 0, y: 0 }, newId)[0]).not.toHaveProperty("parent");
  const [alone] = newWhiteboardItems(copyWhiteboardItems(board, ["c"]), { x: 0, y: 0 }, newId);
  expect(alone).not.toHaveProperty("group");
});

test("what comes from the clipboard is checked", () => {
  expect(read(...board.objects)).toEqual(board.objects);
  expect(read(note("a", { color: "red", onclick: "x", text: 4 }))).toEqual([note("a")]);
  expect(
    read(
      note("a", { x: "1" }),
      note("b", { width: 0 }),
      note("d", { x: 1e300 }),
      note("e", { height: 1e9 }),
      note("c", { kind: "script" }),
      { ...board.objects[4], from: { x: null, y: 1 } },
      null,
    ),
  ).toEqual([]);
  expect(readWhiteboardItems("{")).toEqual([]);
  expect(readWhiteboardItems('{"version":2,"objects":[]}')).toEqual([]);
});

test("a drawing needs whole points inside its box", () => {
  expect(read(note("s", { kind: "stroke", points: [0, 0, 40, 20] }))).toHaveLength(1);
  for (const points of [undefined, [], [1], [0, 0, "4", 2], [-500, 0, 0, 0], [0, 0, 1e9, 0]])
    expect(read(note("s", { kind: "stroke", points })) ?? []).toHaveLength(0);
});
