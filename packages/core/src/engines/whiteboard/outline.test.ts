import { expect, test } from "vitest";
import { whiteboardMessages } from "../../messages/whiteboard.ts";
import { translateGroup } from "../../translate.ts";
import type { WhiteboardContent, WhiteboardItem } from "./contract.ts";
import { whiteboardOutline } from "./outline.ts";

const t = translateGroup(whiteboardMessages);
const box = { x: 0, y: 0, width: 100, height: 100 };

const board: WhiteboardContent<WhiteboardItem> = {
  version: 1,
  objects: [
    { ...box, id: "plan", kind: "frame", order: "a0", text: "Plan" },
    { ...box, id: "ship", kind: "note", order: "a0", parent: "plan", text: "Ship" },
    { ...box, id: "test", kind: "note", order: "a1", parent: "plan", text: "Test" },
    { ...box, id: "ready", kind: "shape", form: "diamond", order: "a1" },
    {
      id: "line",
      kind: "connector",
      order: "a2",
      from: { object: "ship", x: 0, y: 0 },
      to: { object: "ready", x: 0, y: 0 },
    },
  ],
};

test("lists what is in front first, with the names that the board speaks", () => {
  expect(whiteboardOutline(board, { t, open: ["plan"] })).toEqual([
    { value: "line", label: "Connector from Ship to Diamond" },
    { value: "ready", label: "Diamond, empty" },
    {
      value: "plan",
      label: "Frame: Plan",
      children: [
        { value: "test", label: "Note: Test" },
        { value: "ship", label: "Note: Ship" },
      ],
    },
  ]);
});

test("a closed frame is a branch without its rows", () => {
  expect(whiteboardOutline(board, { t }).at(-1)).toMatchObject({ value: "plan", children: [] });
});

test("an object that holds others is a branch too", () => {
  const objects = board.objects.map((item) =>
    item.id === "test" ? { ...item, parent: "ship" } : item,
  );
  expect(whiteboardOutline({ ...board, objects }, { t, open: ["plan", "ship"] })).toContainEqual({
    value: "plan",
    label: "Frame: Plan",
    children: [
      { value: "ship", label: "Note: Ship", children: [{ value: "test", label: "Note: Test" }] },
    ],
  });
});

test("a long branch says how many it leaves out, and keeps those that are asked for", () => {
  expect(
    whiteboardOutline(board, { t, open: ["plan"], most: 1, keep: ["plan"] }).map(
      ({ value, label }) => [value, label],
    ),
  ).toEqual([
    ["line", "Connector from Ship to Diamond"],
    ["plan", "Frame: Plan"],
    ["more ", "1 more object"],
  ]);
});
