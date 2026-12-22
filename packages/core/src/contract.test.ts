import { expect, test } from "vitest";
import { checkAction, checkData, dataType, type ActionSpec, type DataSpec } from "./contract.ts";

const data = {
  title: { type: "string", required: true, holds: "The title" },
  rows: { type: "number", holds: "How many rows" },
  tone: { type: "option", options: ["info", "danger"], holds: "The tone" },
  tags: { type: "list", of: "string", holds: "The tags" },
  accept: { type: "list", of: "string", single: true, holds: "The file types" },
  body: { type: "content", holds: "The body" },
} as const satisfies Record<string, DataSpec>;

const names = (values: Record<string, unknown>) => checkData(data, values).map(({ name }) => name);

test("accepts values that fit", () => {
  expect(names({ title: "A", rows: 2, tone: "info", tags: ["x"] })).toEqual([]);
});

test("names each value that is missing, unknown or of the wrong type", () => {
  expect(names({})).toEqual(["title"]);
  expect(names({ title: 1, rows: "2", tone: "loud", tags: ["x", 3] })).toEqual([
    "title",
    "rows",
    "tone",
    "tags[1]",
  ]);
  expect(names({ title: "A", rows: Number.NaN, size: "lg" })).toEqual(["rows", "size"]);
});

test("takes one string where a list may be single, and any content", () => {
  expect(names({ title: "A", accept: "image/*" })).toEqual([]);
  expect(names({ title: "A", accept: [".png", ".jpg"] })).toEqual([]);
  expect(names({ title: "A", accept: 1 })).toEqual(["accept"]);
  const loop: Record<string, unknown> = {};
  loop["self"] = loop;
  expect(names({ title: loop, body: loop })).toEqual(["title"]);
});

test("tells text apart from places that hold other components", () => {
  const card = {
    children: { type: "components", required: true, holds: "What the card shows" },
    footer: { type: "component", holds: "The footer" },
  } as const satisfies Record<string, DataSpec>;
  expect(Object.values(card).map(dataType)).toEqual(["components", "a component"]);
  expect(checkData(card, { children: [{}, "text"], footer: {} })).toEqual([]);
  expect(checkData(card, {}).map(({ name }) => name)).toEqual(["children"]);
});

test("does not take inherited names for data or actions", () => {
  expect(names({ title: "A", constructor: "x" })).toEqual(["constructor"]);
  expect(checkAction({}, "toString", {})).toHaveLength(1);
});

test("checks an agent's call against the action's inputs", () => {
  const actions: Record<string, ActionSpec> = {
    rename: { summary: "Renames it", inputs: { title: data.title }, effect: "change" },
  };
  expect(checkAction(actions, "rename", { title: "B" })).toEqual([]);
  expect(checkAction(actions, "rename", {})[0]?.message).toBe(
    "title is required: a string. The title.",
  );
  expect(checkAction(actions, "remove", {})[0]?.message).toBe(
    "There is no remove action. Actions: rename.",
  );
});
