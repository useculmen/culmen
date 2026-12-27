import {
  compareWhiteboards,
  undoWhiteboardChange,
  type WhiteboardItem,
} from "@culmen/core/engines/whiteboard";
import { expect, test } from "vitest";
import * as Y from "yjs";
import { sampleUpdate } from "./board/sample.ts";
import { openBoard } from "./sync/board-doc.ts";

const openCopy = () => {
  const doc = new Y.Doc();
  Y.applyUpdate(doc, sampleUpdate());
  const board = openBoard(doc);
  const find = (id: string) => board.board().objects.find((item) => item.id === id);
  const edit = (id: string, fields: object) => {
    const before = board.board();
    const objects = before.objects.map((item) =>
      item.id === id ? ({ ...item, ...fields } as WhiteboardItem) : item,
    );
    const change = compareWhiteboards(before, { ...before, objects });
    board.write(change);
    return change;
  };
  const remove = (id: string) => {
    board.write({ objects: [{ type: "removed", id, before: find(id)! }] });
  };
  const add = (after: object) => {
    const item = after as WhiteboardItem;
    board.write({ objects: [{ type: "added", id: item.id, after: item }] });
  };
  return { ...board, doc, find, edit, remove, add };
};

type Copy = ReturnType<typeof openCopy>;

const join = (one: Copy, other: Copy) => {
  const [first, second] = [one, other].map(({ doc }) => Y.encodeStateAsUpdate(doc));
  Y.applyUpdate(one.doc, second!);
  Y.applyUpdate(other.doc, first!);
  const byId = ({ board }: Copy) => board().objects.toSorted((a, b) => (a.id < b.id ? -1 : 1));
  expect(byId(one)).toEqual(byId(other));
};

const twoCopies = () => [openCopy(), openCopy()] as const;

test("two people who open the sample get one board", () => {
  const [ada, ben] = twoCopies();
  const count = ada.board().objects.length;
  join(ada, ben);
  expect(ada.board().objects).toHaveLength(count);
});

test("a move and a new color of one note both stay", () => {
  const [ada, ben] = twoCopies();
  ada.edit("invite", { x: 40, y: 60 });
  ben.edit("invite", { color: "pink" });
  join(ada, ben);
  expect(ada.find("invite")).toMatchObject({ x: 40, y: 60, color: "pink" });
});

test("two moves of one note leave it where one person put it", () => {
  const [ada, ben] = twoCopies();
  ada.edit("invite", { x: 100, y: 32 });
  ben.edit("invite", { x: 24, y: 300 });
  join(ada, ben);
  const { x, y } = ada.find("invite") as { x: number; y: number };
  expect([
    [100, 32],
    [24, 300],
  ]).toContainEqual([x, y]);
});

test("two edits of one text both stay", () => {
  const [ada, ben] = twoCopies();
  ada.edit("import", { text: "The import of 😀 worked on the first try" });
  ben.edit("import", { text: "The import worked on the second try" });
  join(ada, ben);
  expect(ada.find("import")).toMatchObject({
    text: "The import of 😀 worked on the second try",
  });
});

test("an emoji that changes stays whole", () => {
  const [ada, ben] = twoCopies();
  ada.edit("import", { text: "😀" });
  join(ada, ben);
  ada.edit("import", { text: "😁" });
  join(ada, ben);
  expect(ben.find("import")).toMatchObject({ text: "😁" });
});

test("a note that one person removes is gone, also when the other edits it", () => {
  const [ada, ben] = twoCopies();
  ada.remove("invite");
  ben.edit("invite", { text: "Ask for the team" });
  join(ada, ben);
  expect(ada.find("invite")).toBeUndefined();
  ada.edit("invite", { text: "Again" });
  expect(ada.find("invite")).toBeUndefined();
});

test("a note put in a frame that someone removes stays on the board", () => {
  const [ada, ben] = twoCopies();
  const note = { id: "new", kind: "note", order: "a5", parent: "heard", x: 0, y: 0 };
  ada.remove("heard");
  ben.add({ ...note, width: 160, height: 160 });
  join(ada, ben);
  expect(ada.find("new")).toMatchObject({ kind: "note" });
});

test("what this version does not know stays as it is", () => {
  const [ada, ben] = twoCopies();
  ada.add({ id: "poll", kind: "poll", order: "a9", votes: { yes: 2 } });
  join(ada, ben);
  ben.edit("poll", { order: "b0" });
  join(ada, ben);
  expect(ada.find("poll")).toEqual({ id: "poll", kind: "poll", order: "b0", votes: { yes: 2 } });
});

test("undo leaves what someone else changed since", () => {
  const [ada, ben] = twoCopies();
  const change = ada.edit("invite", { color: "pink", text: "Invite your team" });
  join(ada, ben);
  ben.edit("invite", { color: "blue" });
  join(ada, ben);
  const undone = undoWhiteboardChange(ada.board(), change);
  expect(undone).toHaveProperty("change");
  if ("change" in undone) ada.write(undone.change);
  join(ada, ben);
  expect(ben.find("invite")).toMatchObject({
    color: "blue",
    text: "I did not know that I could invite my team",
  });
});

test("a change keeps every other object as it was, and is told once", () => {
  const ada = openCopy();
  const before = ada.board();
  let count = 0;
  ada.subscribe(() => (count += 1));
  ada.edit("invite", { x: 40, y: 60, text: "Invite" });
  expect(count).toBe(1);
  expect(ada.board().objects.filter((item) => !before.objects.includes(item))).toHaveLength(1);
});
