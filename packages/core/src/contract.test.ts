import { expect, test } from "vitest";
import {
  actionSchema,
  checkAction,
  checkData,
  dataType,
  type ActionSpec,
  type DataSpec,
} from "./contract.ts";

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

const problems = (link: string) =>
  checkData({ link: { type: "url", holds: "The page" } }, { link }).length;

test("takes an address that opens a page, a mail or a call, and refuses one that runs code", () => {
  for (const link of [
    "https://a.example/x?y#z",
    "HTTP://a.example",
    "mailto:ada@a.example",
    "tel:+441234",
    "/orders/1",
    "orders",
    "?page=2",
    "#top",
  ])
    expect([link, problems(link)]).toEqual([link, 0]);
  for (const link of [
    "javascript:alert(1)",
    "JaVaScRiPt:alert(1)",
    " \u0001javascript:alert(1)",
    "java\tscript:alert(1)",
    "java\nscript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    " DATA:text/html,x",
    "vbscript:x",
    "file:///etc/passwd",
    "blob:https://a.example/1",
    "https://",
  ])
    expect([link, problems(link)]).toEqual([link, 1]);
});

test("takes one string where a list may be single, and any content", () => {
  expect(names({ title: "A", accept: "image/*" })).toEqual([]);
  expect(names({ title: "A", accept: [".png", ".jpg"] })).toEqual([]);
  expect(names({ title: "A", accept: 1 })).toEqual(["accept"]);
  const loop: Record<string, unknown> = {};
  loop["self"] = loop;
  expect(names({ title: loop, body: loop })).toEqual(["title"]);
});

test("takes rows with any fields, and names the row and the field of a value it cannot show", () => {
  const rows = { rows: { type: "list", of: "row", holds: "The rows" } } as const;
  const found = (value: unknown) => checkData(rows, { rows: value }).map(({ name }) => name);
  expect(found([{ city: "Oslo", guests: 2, paid: true, note: null }, {}])).toEqual([]);
  expect(found([{ city: "Oslo" }, { city: ["Oslo"], guests: Number.NaN, note: {} }])).toEqual([
    "rows[1].city",
    "rows[1].guests",
    "rows[1].note",
  ]);
  expect(found(["Oslo", null])).toEqual(["rows[0]", "rows[1]"]);
  expect(found({ city: "Oslo" })).toEqual(["rows"]);
  expect(dataType(rows.rows)).toBe("a list of rows");
});

test("refuses a list that is longer than the component can show", () => {
  const rows = { rows: { type: "list", of: "row", most: 2, holds: "The rows" } } as const;
  expect(checkData(rows, { rows: [{}, {}] })).toEqual([]);
  expect(checkData(rows, { rows: [{}, {}, {}] })).toEqual([
    { name: "rows", message: "rows takes a list of rows, 2 at most, not 3." },
  ]);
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

test("describes the inputs of an action as a JSON schema", () => {
  const schema = actionSchema({
    inputs: {
      key: { type: "option", options: ["a", "b"], required: true, holds: "The key" },
      values: { type: "list", of: "string", single: true, most: 3, holds: "The values" },
      rows: {
        type: "list",
        of: { id: { type: "number", required: true, holds: "The id" } },
        holds: "The rows",
      },
    },
  });
  expect(schema).toEqual({
    type: "object",
    properties: {
      key: { enum: ["a", "b"], description: "The key" },
      values: {
        anyOf: [{ type: "string" }, { type: "array", items: { type: "string" }, maxItems: 3 }],
        description: "The values",
      },
      rows: {
        type: "array",
        items: {
          type: "object",
          properties: { id: { type: "number", description: "The id" } },
          required: ["id"],
          additionalProperties: false,
        },
        description: "The rows",
      },
    },
    required: ["key"],
    additionalProperties: false,
  });
});
