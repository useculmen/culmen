import { expect, test } from "vitest";
import { defineSpec, type ComponentSpec } from "../index.ts";
import { createA2uiCatalog } from "./a2ui-catalog.ts";
import { isA2uiIdentifier } from "./a2ui-messages.ts";

const sample = {
  category: "actions",
  status: "beta",
  since: "0.1",
  summary: "A sample.",
  parts: {},
  props: {},
  markup: { html: "", slots: {}, attributes: {} },
  dataAttributes: [],
  cssVars: [],
  keyboard: {},
  a11y: { role: "none", wcag: [] },
  useWhen: ["Testing"],
  doNotUseWhen: [],
} as const;

const common = (name: string) => ({ $ref: `common_types.json#/$defs/${name}` });
const bound = { $ref: "#/$defs/Bound" };

const schemaOf = (spec: ComponentSpec) => createA2uiCatalog([spec]).components[spec.name];

test("lets props, data and state be literals or bound to data", () => {
  const spec = defineSpec({
    ...sample,
    name: "Gauge",
    props: { tone: { type: ["info", "danger"], default: "info" } },
    data: {
      title: { type: "content", required: true, holds: "The title" },
      body: { type: "components", holds: "What it shows" },
      marks: {
        type: "list",
        strings: true,
        of: { at: { type: "number", required: true, holds: "Where" } },
        holds: "The marks",
      },
      panels: {
        type: "list",
        of: { panel: { type: "component", required: true, holds: "The panel" } },
        holds: "The panels",
      },
    },
    state: {
      range: { type: "readonly [number, number] | null", holds: "The range" },
      sort: { type: "GaugeSort", holds: "The sort" },
    },
  });
  expect(schemaOf(spec)).toEqual({
    type: "object",
    description: "A sample. Use it when: Testing.",
    properties: {
      component: { const: "Gauge" },
      title: { ...common("DynamicString"), description: "The title" },
      body: { ...common("ChildList"), description: "What it shows" },
      marks: {
        anyOf: [
          {
            type: "array",
            items: {
              anyOf: [
                common("DynamicString"),
                {
                  type: "object",
                  properties: { at: { ...common("DynamicNumber"), description: "Where" } },
                  required: ["at"],
                  additionalProperties: false,
                },
              ],
            },
          },
          bound,
        ],
        description: "The marks",
      },
      panels: {
        type: "array",
        items: {
          type: "object",
          properties: { panel: { ...common("Child"), description: "The panel" } },
          required: ["panel"],
          additionalProperties: false,
        },
        description: "The panels",
      },
      tone: { anyOf: [{ enum: ["info", "danger"] }, bound], default: "info" },
      range: {
        anyOf: [{ type: "array", items: common("DynamicNumber"), minItems: 2, maxItems: 2 }, bound],
        description: "The range",
      },
    },
    required: ["component", "title"],
  });
});

test("gives a component that can be pressed a required action and checks", () => {
  const spec = defineSpec({
    ...sample,
    name: "Go",
    data: {},
    actions: { press: { summary: "Goes", inputs: {}, effect: "change" } },
  });
  expect(schemaOf(spec)).toMatchObject({
    allOf: [
      common("Checkable"),
      {
        properties: { action: { ...common("Action"), description: "Goes" } },
        required: ["component", "action"],
      },
    ],
  });
});

test("asks for the accessible name in @accessibility, and requires it when the spec does", () => {
  const label = { type: "string", required: true, holds: "What it does" } as const;
  const { properties, required } = schemaOf(
    defineSpec({ ...sample, name: "Close", data: { "aria-label": label } }),
  )!;
  expect(Object.keys(properties as object)).not.toContain("aria-label");
  expect(properties).toMatchObject({
    "@accessibility": { required: ["label"], properties: { label: { description: label.holds } } },
  });
  expect(required).toEqual(["component", "@accessibility"]);
});

test("lists only specs with data, and no component whose input would be lost", () => {
  const invalid = { invalid: { type: "boolean", default: false } } as const;
  const { components } = createA2uiCatalog([
    defineSpec({ ...sample, name: "Plain" }),
    defineSpec({ ...sample, name: "Line", data: {} }),
    defineSpec({ ...sample, name: "Approval", data: {}, needsApp: true }),
    defineSpec({ ...sample, name: "Files", props: invalid, data: {} }),
    defineSpec({
      ...sample,
      name: "Upload",
      props: invalid,
      data: {},
      state: {
        files: { type: "File[]", holds: "The files" },
        open: { type: "boolean", holds: "Whether it is open" },
      },
    }),
    defineSpec({
      ...sample,
      name: "Filters",
      data: {},
      state: { filters: { type: "Filter[]", holds: "The filters" } },
    }),
    defineSpec({
      ...sample,
      name: "Grid",
      data: {},
      state: {
        sort: { type: "Sort | null", holds: "The sort" },
        page: { type: "number", holds: "The page" },
      },
    }),
  ]);
  expect(Object.keys(components)).toEqual(["Line", "Grid"]);
});

test("offers no binding for a list that holds components at any depth", () => {
  const cell = { type: "component", holds: "The cell" } as const;
  const cells = { type: "list", of: { cell }, holds: "The cells" } as const;
  const data = { rows: { type: "list", of: { cells }, holds: "The rows" } } as const;
  expect(JSON.stringify(schemaOf(defineSpec({ ...sample, name: "Layout", data })))).not.toContain(
    bound.$ref,
  );
});

test("describes a row as an object with any fields, each of them text, a number or a boolean", () => {
  const rows = { type: "list", of: "row", most: 9, required: true, holds: "The rows" } as const;
  const { properties } = schemaOf(defineSpec({ ...sample, name: "Rows", data: { rows } }))!;
  expect(properties).toMatchObject({
    rows: {
      anyOf: [
        {
          type: "array",
          maxItems: 9,
          items: {
            type: "object",
            additionalProperties: {
              anyOf: [
                common("DynamicString"),
                common("DynamicNumber"),
                common("DynamicBoolean"),
                { type: "null" },
              ],
            },
          },
        },
        bound,
      ],
    },
  });
});

test("matches nothing where a catalog lists nothing", () => {
  const { $defs, instructions } = createA2uiCatalog([], { functions: {} });
  expect([$defs["anyComponent"], $defs["anyFunction"]]).toMatchObject([{ not: {} }, { not: {} }]);
  expect(instructions).not.toContain("formatString");
});

test("describes Culmen's own specs, leaving errors to checks", () => {
  const specs = Object.values(
    import.meta.glob<ComponentSpec>("../specs/*.ts", { eager: true, import: "default" }),
  );
  const { components, functions, $defs } = createA2uiCatalog(specs);
  expect(components["TextField"]).toMatchObject({ allOf: [common("Checkable"), {}] });
  expect(JSON.stringify(components["TextField"])).not.toMatch(/"(?:invalid|error)":/);
  const properties = Object.values(components).flatMap((schema) => {
    const [, own] = (schema["allOf"] ?? [null, schema]) as [unknown, { properties: object }];
    return Object.keys(own.properties);
  });
  expect(
    [...Object.keys(components), ...Object.keys(functions), ...properties].filter(
      (name) => name !== "@accessibility" && !isA2uiIdentifier(name),
    ),
  ).toEqual([]);
  expect($defs["anyComponent"]).toMatchObject({
    oneOf: Object.keys(components).map((name) => ({ $ref: `#/components/${name}` })),
  });
});
