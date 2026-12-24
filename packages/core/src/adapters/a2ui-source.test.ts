import { expect, test } from "vitest";
import { a2uiSource } from "./a2ui-source.ts";
import { a2uiBasicCatalogId, type A2uiValue } from "./a2ui.ts";
import type { A2uiComponent } from "./a2ui-messages.ts";

const page = (components: readonly A2uiComponent[], data: A2uiValue = {}) =>
  a2uiSource(
    {
      id: "notes",
      catalogId: a2uiBasicCatalogId,
      sendDataModel: false,
      data,
      components: Object.fromEntries(components.map((component) => [component.id, component])),
    },
    { framework: "solid" },
  );

const context = { true: true, false: false, null: null };

test("says what it left out instead of writing a part that differs", () => {
  const { code, notes } = page([
    { id: "root", component: "Column", children: ["price", "map", "photo", "title"] },
    { id: "price", component: "Text", text: { "@call": "latestPrice", args: {} } },
    { id: "map", component: "Map" },
    { id: "photo", component: "Image", url: "https://files.example/a.png", description: "A dog" },
    { id: "title", component: "Text", text: "Still here" },
  ]);
  expect(notes).toMatchInlineSnapshot(`
    [
      "Text price: its text is fixed, because it calls latestPrice, which only the agent has.",
      "Map map: this component is not known, so it is left out.",
      "Image photo: the app does not load its address, so it is a link.",
    ]
  `);
  expect(code).toContain("Still here");
  expect(code).not.toContain("latestPrice");
});

test("ends on a list that repeats itself", () => {
  const { notes } = page(
    [
      { id: "root", component: "Column", children: { componentId: "row", path: "/rows" } },
      { id: "row", component: "Column", children: { componentId: "row", path: "rows" } },
    ],
    { rows: [{ rows: [{ rows: [] }] }] },
  );
  expect(notes).toMatchInlineSnapshot(`
    [
      "Column row: it repeats inside itself, so the page stops there.",
    ]
  `);
});

test("reads a surface that a store holds behind a proxy", () => {
  const data = new Proxy({ name: "Mona" }, {});
  const { code } = page(
    [{ id: "root", component: "TextField", label: "Name", value: { "@path": "/name" } }],
    data,
  );
  expect(code).toContain('name: "Mona"');
});

const list = (template: A2uiComponent, rows: A2uiValue) =>
  page(
    [
      { id: "root", component: "List", children: { componentId: "row", path: "/rows" } },
      { ...template, id: "row" },
    ],
    { rows },
  );

test("draws text as Markdown when any row or value holds it", () => {
  const rows = list({ id: "", component: "Text", text: { "@path": "name" } }, [
    { name: "Hi" },
    { name: "**Bold**" },
  ]);
  const filled = page(
    [
      {
        id: "root",
        component: "Text",
        text: { "@call": "formatString", args: { value: "Hi ${/name}" } },
      },
    ],
    { name: "**Ada**" },
  );
  for (const { code, notes } of [rows, filled]) {
    expect(code).toContain("<Markdown");
    expect(notes).toEqual([expect.stringContaining("its text can hold Markdown")]);
  }
});

test("says when a choice that data makes is fixed", () => {
  const { notes } = list({ id: "", component: "Button", variant: { "@path": "look" } }, [
    { look: "primary" },
    { look: "borderless" },
  ]);
  expect(notes).toEqual(["Button row: its variant is fixed."]);
});

const named = (name: string) =>
  a2uiSource(
    {
      id: "7",
      catalogId: a2uiBasicCatalogId,
      sendDataModel: false,
      data: {},
      components: { root: { id: "root", component: "Button" } },
    },
    { framework: "react", name },
  ).name;

test("takes any name for the page", () => {
  expect(["2024 report", "button", "boolean", "削除"].map(named)).toEqual([
    "Surface2024Report",
    "ButtonPage",
    "BooleanPage",
    "Surface7Page",
  ]);
});

test("writes no tag from the text or data of a surface", () => {
  const tag = "</script><!--";
  const { code } = page(
    [
      { id: "root", component: "Column", children: ["note", "row", "name"] },
      { id: "note", component: "Text", text: tag },
      { id: "row", component: "List", children: { componentId: "item", path: "/rows" } },
      {
        id: "item",
        component: "Text",
        text: { "@call": "formatString", args: { value: `${tag} \${city}` } },
      },
      { id: "name", component: "TextField", label: tag, value: { "@path": "/name" } },
    ],
    { name: tag, rows: [{ city: tag }] },
  );
  expect(code).toContain("\\u003c/script\\u003e\\u003c!--");
  expect(code).not.toMatch(/<\/script|<!--/);
});

test("writes a field whose name is also its value in full", () => {
  const { code } = page([
    { id: "root", component: "Button", child: "label", action: { event: { name: "go", context } } },
    { id: "label", component: "Text", text: "Go" },
  ]);
  expect(code).toContain("{ true: true, false: false, null: null }");
});
