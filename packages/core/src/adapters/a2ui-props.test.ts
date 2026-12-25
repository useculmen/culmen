import { expect, test } from "vitest";
import { defineSpec } from "../index.ts";
import type { A2uiSurface } from "./a2ui.ts";
import { resolveA2uiSurface } from "./a2ui.ts";
import { a2uiProps, a2uiSlots } from "./a2ui-props.ts";
import type { A2uiFields, A2uiValue } from "./a2ui-values.ts";

const spec = defineSpec({
  name: "Sample",
  category: "forms",
  status: "draft",
  since: "0.1",
  summary: "A sample.",
  props: {
    size: { type: ["sm", "md"], default: "md" },
    disabled: { type: "boolean", default: false },
    invalid: { type: "boolean", default: false },
  },
  data: {
    label: { type: "content", holds: "The label", required: true },
    error: { type: "content", holds: "The error" },
    count: { type: "number", holds: "The count" },
    link: { type: "url", holds: "The page" },
    picture: { type: "url", loads: "image", holds: "The picture" },
    children: { type: "content", holds: "The text" },
    cells: { type: "list", of: "row", holds: "Rows with any fields" },
    end: { type: "component", holds: "The end" },
    rows: {
      type: "list",
      of: {
        title: { type: "string", holds: "The title", required: true },
        cell: { type: "components", holds: "The cell" },
      },
      holds: "The rows",
      required: true,
    },
  },
  state: {
    value: { type: "string | null", holds: "The value" },
    range: { type: "readonly [number, number]", holds: "The range" },
  },
  actions: { press: { summary: "Presses it", inputs: {}, effect: "change" } },
  parts: {},
  markup: { html: "", slots: {}, attributes: {} },
  dataAttributes: [],
  cssVars: [],
  keyboard: {},
  a11y: { role: "generic", wcag: [] },
  useWhen: [],
  doNotUseWhen: [],
});

const text = (id: string) => ({ id, component: "Sample", label: id });

const propsOf = (props: A2uiFields, data: A2uiValue = {}) => {
  const surface: A2uiSurface = {
    id: "s",
    catalogId: "c",
    sendDataModel: false,
    data,
    components: {
      root: { id: "root", component: "Sample", ...props },
      a: text("a"),
      b: text("b"),
    },
  };
  const logics = { c: { functions: {}, slots: { Sample: a2uiSlots(spec) } } };
  const node = resolveA2uiSurface(surface, logics).root!;
  return a2uiProps(spec, {
    node,
    errors: node.errors,
    slot: (path) => node.slots[path]!.map(({ id }) => id),
    media: () => undefined,
  });
};

test("passes rows on as they are, without values that a cell cannot show", () => {
  const cells = [
    { city: "Oslo", guests: 2, paid: false, note: null },
    { city: { "@path": "/city" }, guests: { deep: 1 }, note: ["a"] },
    "Oslo",
  ];
  expect(propsOf({ cells }, { city: "Rome" })["cells"]).toEqual([cells[0], { city: "Rome" }]);
  expect(propsOf({ cells: { "@path": "/rows" } }, { rows: [{ a: 1 }] })["cells"]).toEqual([
    { a: 1 },
  ]);
});

test("finds the places for child components at any depth", () => {
  expect(a2uiSlots(spec)).toEqual(["end", "rows/*/cell"]);
});

test("turns a component of an agent into props, with its children in place", () => {
  expect(
    propsOf(
      {
        label: "Hi",
        size: "sm",
        count: "4",
        link: "https://a.example/",
        children: "a",
        end: "a",
        rows: [{ title: "One", cell: ["a", "b"] }, { title: 2 }],
        value: { "@path": "/value" },
      },
      { value: 7 },
    ),
  ).toEqual({
    label: "Hi",
    size: "sm",
    count: 4,
    link: "https://a.example/",
    children: "a",
    end: ["a"],
    rows: [{ title: "One", cell: ["a", "b"] }, { title: "2" }],
    value: "7",
    invalid: false,
    error: undefined,
  });
});

test("passes nothing the spec does not name, and nothing of the wrong kind", () => {
  expect(
    propsOf({
      innerHTML: "<img src=x onerror=alert(1)>",
      onclick: "alert(1)",
      ref: "x",
      size: "huge",
      count: "many",
      link: " JAVA\tscript:alert(1)",
      picture: "https://tracker.example/pixel.png",
      rows: ["no", { title: "One", innerHTML: "x" }],
      range: [1],
    }),
  ).toEqual({ label: "", rows: [{ title: "One" }], invalid: false, error: undefined });
});

test("lets a value the agent only starts with be edited, and controls a bound one", () => {
  expect(propsOf({ value: "a", range: [1, 2] })).toMatchObject({
    defaultValue: "a",
    defaultRange: [1, 2],
  });
  expect(propsOf({ value: { "@path": "/none" } })).toHaveProperty("value", null);
});

test("names a component from its accessibility and reports failed checks", () => {
  expect(
    propsOf({
      "@accessibility": { label: "Name", description: "As on the card" },
      "@checks": [{ condition: false, message: "Enter a name" }],
    }),
  ).toMatchObject({
    label: "Name",
    "aria-description": "As on the card",
    invalid: true,
    error: "Enter a name",
    disabled: true,
  });
});
