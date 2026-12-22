import { describe, expect, test } from "vitest";
import { checkAction, checkData, type DataValues } from "../../contract.ts";
import {
  boardActions,
  boardData,
  cardsByColumn,
  moveCard,
  placeCards,
  type BoardCard,
  type BoardColumn,
} from "./index.ts";

const columns: BoardColumn[] = [
  { id: "todo", label: "Todo" },
  { id: "doing", label: "Doing", limit: 1 },
  { id: "done", label: "Done" },
];

const card = (id: string, column: string): BoardCard => ({ id, label: id.toUpperCase(), column });

const cards = [card("a", "todo"), card("b", "doing"), card("c", "todo"), card("d", "todo")];

const shown = (list: readonly BoardCard[]) =>
  Object.fromEntries(
    [...cardsByColumn(columns, list)].map(([column, held]) => [column, held.map(({ id }) => id)]),
  );

const moved = (id: string, column: string, index?: number) =>
  moveCard(columns, cards, { card: id, column, ...(index !== undefined && { index }) });

describe("cards by column", () => {
  test("every column has a list in column order, and a card of no column is left out", () => {
    const lists = cardsByColumn([{ id: "2" }, { id: "1" }], [card("a", "1"), card("b", "3")]);
    expect([...lists]).toEqual([
      ["2", []],
      ["1", [card("a", "1")]],
    ]);
  });
});

describe("moving a card", () => {
  test("to a place in another column says where it came from and what it is before", () => {
    const result = moved("b", "todo", 1)!;
    expect(shown(result.cards)).toEqual({ todo: ["a", "b", "c", "d"], doing: [], done: [] });
    expect(result.move).toEqual({
      card: "b",
      from: "doing",
      to: "todo",
      index: 1,
      before: "c",
      after: "a",
    });
  });

  test("without a place goes to the end, past a column's limit too", () => {
    const result = moved("a", "doing")!;
    expect(shown(result.cards)).toEqual({ todo: ["c", "d"], doing: ["b", "a"], done: [] });
    expect(result.move).toEqual({ card: "a", from: "todo", to: "doing", index: 1, after: "b" });
  });

  test("into an empty column works", () => {
    expect(shown(moved("c", "done")!.cards)).toEqual({
      todo: ["a", "d"],
      doing: ["b"],
      done: ["c"],
    });
  });

  test("within its column counts places without the card itself", () => {
    expect(shown(moved("a", "todo", 1)!.cards).todo).toEqual(["c", "a", "d"]);
    expect(shown(moved("a", "todo", 2)!.cards).todo).toEqual(["c", "d", "a"]);
    expect(shown(moved("d", "todo", 0)!.cards).todo).toEqual(["d", "a", "c"]);
  });

  test("made while a filter hides cards repeats on the full list", () => {
    const visible = cards.filter(({ id }) => id !== "a" && id !== "c");
    const { move } = moveCard(columns, visible, { card: "b", column: "todo", index: 0 })!;
    const next = { card: "b", column: "todo", before: move.before! };
    expect(shown(moveCard(columns, cards, next)!.cards).todo).toEqual(["a", "c", "b", "d"]);
    const last = { card: "b", column: "todo", after: "c" };
    expect(shown(moveCard(columns, cards, last)!.cards).todo).toEqual(["a", "c", "b", "d"]);
    expect(moveCard(columns, cards, { card: "a", column: "done", before: "b" })).toBeUndefined();
  });

  test("a place out of range is the nearest one", () => {
    expect(moved("b", "todo", 99)!.move.index).toBe(3);
    expect(moved("b", "todo", -4)!.move.index).toBe(0);
  });

  test("changes nothing for its own place, an unknown card or an unknown column", () => {
    expect(moved("c", "todo", 1)).toBeUndefined();
    expect(moved("d", "todo")).toBeUndefined();
    expect(moved("z", "done")).toBeUndefined();
    expect(moved("a", "archive")).toBeUndefined();
  });

  test("keeps the given cards and every other card as they were", () => {
    const before = structuredClone(cards);
    const result = moved("a", "done")!;
    expect(cards).toEqual(before);
    expect(result.cards.filter(({ id }) => id !== "a")).toEqual(cards.slice(1));
    expect(result.cards.find(({ id }) => id === "b")).toBe(cards[1]);
  });
});

test("placeCards puts each card where the lists say and keeps the rest", () => {
  const placed = placeCards(cards, { doing: ["b"], todo: ["c", "a", "gone"] });
  expect(placed.slice(0, 3).map(({ id, column }) => [id, column])).toEqual([
    ["b", "doing"],
    ["c", "todo"],
    ["a", "todo"],
  ]);
  expect(placed.map(({ id }) => id).toSorted()).toEqual(cards.map(({ id }) => id).toSorted());
});

describe("the board contract", () => {
  test("the data in the spec is the type the component takes", () => {
    const data: DataValues<typeof boardData> = { columns, cards };
    const typed: { columns: BoardColumn[]; cards: BoardCard[] } = data;
    expect(checkData(boardData, { ...typed })).toEqual([]);
  });

  test("an agent names the card and the column, and may name the place", () => {
    expect(checkAction(boardActions, "move", { card: "a", column: "done" })).toEqual([]);
    expect(checkAction(boardActions, "move", { card: "a", column: "done", index: 0 })).toEqual([]);
    expect(checkAction(boardActions, "move", { card: "a" })).toMatchObject([{ name: "column" }]);
  });
});
