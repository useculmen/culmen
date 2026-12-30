import { expect, test } from "vitest";
import * as Y from "yjs";
import { yjsRecords } from "../../adapters/yjs.ts";
import { createRecordSteps } from "../together/index.ts";
import {
  addedOrder,
  cardsByColumn,
  moveCard,
  movePatches,
  orderCards,
  type MoveRequest,
  type OrderedCard,
} from "./index.ts";

const columns = [{ id: "todo" }, { id: "doing" }, { id: "done" }];

const twoBoards = (...ids: string[]) => {
  const docs = [new Y.Doc(), new Y.Doc()] as const;
  const meet = () => {
    const updates = docs.map((doc) => Y.encodeStateAsUpdate(doc));
    for (const doc of docs) for (const update of updates) Y.applyUpdate(doc, update, "network");
  };
  const [ann, ben] = docs.map((doc) => {
    const cards = yjsRecords<OrderedCard>(doc.getMap("cards"), {
      textFields: ["label"],
      orderBy: "order",
    });
    const steps = createRecordSteps(cards, { together: [["column", "order"]] });
    return {
      cards,
      steps,
      move: (request: MoveRequest) =>
        steps.change(
          movePatches(cards.records(), moveCard(columns, cards.records(), request)!.move),
        ),
      shown: () =>
        [...cardsByColumn(columns, cards.records())]
          .map(([, held]) => held.map(({ id }) => id).join(""))
          .join("|"),
    };
  }) as [Board, Board];
  type Board = {
    cards: ReturnType<typeof yjsRecords<OrderedCard>>;
    steps: ReturnType<typeof createRecordSteps<OrderedCard>>;
    move: (request: MoveRequest) => void;
    shown: () => string;
  };
  const start = orderCards(ids.map((id) => ({ id, label: id, column: "todo" })));
  ann.cards.change(start.map((after) => ({ type: "added", id: after.id, after })));
  meet();
  return { ann, ben, meet };
};

test("two people move different cards, and both moves stay", () => {
  const { ann, ben, meet } = twoBoards("a", "b", "c", "d");
  ann.move({ card: "d", column: "todo", before: "b" });
  ben.move({ card: "a", column: "todo", after: "c" });
  ben.move({ card: "b", column: "doing" });
  expect(ann.shown()).toBe("adbc||");
  expect(ben.shown()).toBe("cad|b|");
  meet();
  expect(ann.shown()).toBe(ben.shown());
  expect(ann.shown()).toBe("dca|b|");
});

test("two people move one card, and it stays in one place on both boards", () => {
  const { ann, ben, meet } = twoBoards("a", "b");
  ann.move({ card: "a", column: "doing" });
  ben.move({ card: "a", column: "done" });
  meet();
  expect(ann.shown()).toBe(ben.shown());
  expect(ann.shown()).toMatch(/^b\|(a\||\|a)$/);
});

test("a card goes between two that others put in one place at the same moment", () => {
  const { ann, ben, meet } = twoBoards("a", "b", "c");
  ann.move({ card: "a", column: "doing" });
  ben.move({ card: "b", column: "doing" });
  meet();
  expect(ann.shown()).toBe("c|ab|");
  ann.move({ card: "c", column: "doing", before: "a" });
  expect(ann.shown()).toBe("|cab|");
  ann.steps.undo();
  expect(ann.shown()).toBe("c|ab|");
  ann.move({ card: "c", column: "doing", before: "b" });
  expect(ann.shown()).toBe("|acb|");
  ann.steps.undo();
  expect(ann.shown()).toBe("c|ab|");
  ann.steps.redo();
  expect(ann.shown()).toBe("|acb|");
  expect(addedOrder(ann.cards.records(), "doing") > ann.cards.records().at(-1)!.order).toBe(true);
});

test("undo takes back only the person's own moves", () => {
  const { ann, ben, meet } = twoBoards("a", "b", "c");
  ann.move({ card: "a", column: "doing" });
  ann.move({ card: "b", column: "doing" });
  meet();
  ben.move({ card: "b", column: "done" });
  ben.steps.change([
    { type: "changed", id: "a", before: { label: "a" }, after: { label: "a, today" } },
  ]);
  meet();
  expect(ann.steps.undo()).toBe(true);
  meet();
  expect(ben.shown()).toBe("ac||b");
  expect(ben.cards.records()[0]!.label).toBe("a, today");
  expect(ann.steps.canUndo()).toBe(false);
  expect(ann.steps.redo()).toBe(true);
  meet();
  expect(ben.shown()).toBe("c|a|b");
});

test("undo of a move leaves a card where someone else then put it in the column", () => {
  const { ann, ben, meet } = twoBoards("a", "b", "c");
  ben.move({ card: "b", column: "doing" });
  ben.move({ card: "c", column: "doing" });
  meet();
  ann.move({ card: "a", column: "doing", before: "b" });
  meet();
  ben.move({ card: "a", column: "doing", after: "c" });
  meet();
  expect(ann.shown()).toBe("|bca|");
  expect(ann.steps.canUndo()).toBe(false);
  expect(ann.steps.undo()).toBe(false);
  expect(ann.shown()).toBe("|bca|");
});

test("undo brings back a removed card and takes out an added one that nobody else changed", () => {
  const { ann, ben, meet } = twoBoards("a", "b");
  const [first] = ann.cards.records();
  ann.steps.change([{ type: "removed", id: "a", before: first! }]);
  const added = { id: "n", label: "New", column: "done", order: "a0" };
  ann.steps.change([{ type: "added", id: "n", after: added }]);
  const kept = { ...added, id: "k", column: "doing" };
  ann.steps.change([{ type: "added", id: "k", after: kept }]);
  meet();
  ben.steps.change([
    { type: "changed", id: "k", before: { label: "New" }, after: { label: "New plan" } },
  ]);
  meet();
  expect(ann.shown()).toBe("b|k|n");
  ann.steps.undo();
  expect(ann.shown()).toBe("b|k|");
  ann.steps.undo();
  expect(ann.shown()).toBe("ab|k|");
});
