import { expect, test } from "vitest";
import type { DataSpec } from "../../contract.ts";
import { a2uiFunctionSpecs, isGenerative } from "../../adapters/a2ui-catalog.ts";
import { iconChoice } from "../../icon-data.ts";
import type { ComponentSpec } from "../../spec.ts";
import { catalogSteps, upgradeComponent, type CatalogStep } from "./level.ts";

const modules = import.meta.glob<{ default: ComponentSpec }>("../../specs/*.ts", { eager: true });
const specs = Object.values(modules)
  .map((module) => module.default)
  .filter((spec) => spec !== undefined && isGenerative(spec));

const separator = " | ";
const line = (...parts: readonly unknown[]) => parts.join(separator);

const dataPromises = (path: string, spec: DataSpec): string[] => {
  const own = [
    ...(spec.required ? [] : [line(path, "may be left out")]),
    ...(spec.type === "list" && spec.most !== undefined ? [line(path, "up to", spec.most)] : []),
  ];
  if (spec.type === "option")
    return spec.options === iconChoice.options
      ? [...own, line(path, "takes", "icon")]
      : [...own, ...spec.options.map((option) => line(path, "takes", JSON.stringify(option)))];
  if (spec.type !== "list") return [...own, line(path, "takes", spec.type)];
  if (typeof spec.of === "string")
    return [
      ...own,
      line(path, "takes", `list of ${spec.of}`),
      ...(spec.single ? [line(path, "takes", spec.of)] : []),
    ];
  return [
    ...own,
    line(path, "takes", "list"),
    ...(spec.strings ? [line(path, "takes", "list of string")] : []),
    ...Object.entries(spec.of).flatMap(([name, field]) => dataPromises(`${path}/*/${name}`, field)),
  ];
};

const componentPromises = (spec: ComponentSpec): string[] => [
  line(spec.name, "is a component"),
  ...Object.entries(spec.data ?? {}).flatMap(([name, data]) =>
    dataPromises(`${spec.name}/${name}`, data),
  ),
  ...Object.entries(spec.props).flatMap(([name, { type, default: start }]) => [
    ...(type === "boolean" ? [true, false] : type).map((option) =>
      line(`${spec.name}/${name}`, "takes", JSON.stringify(option)),
    ),
    line(`${spec.name}/${name}`, "starts as", JSON.stringify(start)),
  ]),
  ...Object.entries(spec.state ?? {}).flatMap(([name, { type }]) =>
    type.split(separator).map((kept) => line(`${spec.name}/${name}`, "keeps", kept)),
  ),
  ...(spec.actions?.["press"] ? [line(spec.name, "can be pressed")] : []),
];

const functionPromises = Object.entries(a2uiFunctionSpecs).flatMap(([name, { args, required }]) => [
  line(`${name}()`, "is a function"),
  ...Object.keys(args).map((arg) => line(`${name}()/${arg}`, "takes", "value")),
  ...Object.keys(args)
    .filter((arg) => !(required as readonly string[]).includes(arg))
    .map((arg) => line(`${name}()/${arg}`, "may be left out")),
]);

const promisesOf = (list: readonly ComponentSpec[]) => [
  ...iconChoice.options.map((icon) => line("icon", "takes", icon)),
  ...functionPromises,
  ...list.flatMap(componentPromises),
];

const split = (promise: string) => promise.split(separator) as [string, string, string?];

const follow = (promise: string, steps: readonly CatalogStep[]) =>
  steps.reduce((current, step) => {
    const [path, says, what] = split(current);
    const [component, ...rest] = path.split("/");
    if (component !== step.component) return current;
    if (!("prop" in step))
      return line([step.becomes, ...rest].join("/"), ...split(current).slice(1));
    const prop = rest.join("/");
    if ("wasDefault" in step)
      return prop === step.prop && says === "starts as" && what === JSON.stringify(step.wasDefault)
        ? line(path, "takes", what)
        : current;
    if ("option" in step)
      return prop === step.prop && what === JSON.stringify(step.option)
        ? line(path, says, JSON.stringify(step.becomes))
        : current;
    if (prop !== step.prop && !prop.startsWith(`${step.prop}/`)) return current;
    const renamed = [...step.prop.split("/").slice(0, -1), step.becomes].join("/");
    return line(
      `${component}/${renamed}${prop.slice(step.prop.length)}`,
      ...split(current).slice(1),
    );
  }, promise);

const broken = (
  promised: readonly string[],
  offered: readonly string[],
  steps: readonly CatalogStep[] = catalogSteps,
) => {
  const now = new Set(offered);
  const limits = new Map(
    offered
      .map(split)
      .flatMap(([path, says, most]) => (says === "up to" ? [[path, most]] : [])) as [
      string,
      string,
    ][],
  );
  const kept = promised.map((promise) => follow(promise, steps));
  const paths = new Set(kept.map((promise) => split(promise)[0]));
  const old = new Set(kept);
  return [
    ...kept.filter((promise) => {
      const [path, says, most] = split(promise);
      if (says === "up to") return Number(limits.get(path) ?? Infinity) < Number(most);
      return !now.has(promise);
    }),
    ...[...limits]
      .filter(
        ([path, most]) =>
          paths.has(path) &&
          !kept.some((promise) => promise.startsWith(line(path, "up to"))) &&
          !old.has(line(path, "up to", most)),
      )
      .map(([path, most]) => `${line(path, "up to", most)} is a new limit`),
    ...new Set(
      offered
        .map((promise) => split(promise)[0])
        .filter(
          (path) =>
            path.includes("/") &&
            !paths.has(path) &&
            paths.has(path.slice(0, path.lastIndexOf("/")).replace(/\/\*$/, "")) &&
            offered.some((promise) => promise.startsWith(line(path, "takes"))) &&
            !offered.some(
              (promise) =>
                promise === line(path, "may be left out") ||
                promise.startsWith(line(path, "starts as")),
            ),
        )
        .map((path) => `${path} is newly required`),
    ),
  ];
};

const offered = promisesOf(specs);

const promised = Object.values(
  import.meta.glob<string>("./catalog-promises.txt", {
    eager: true,
    query: "?raw",
    import: "default",
  }),
).flatMap((text) => text.split("\n").filter((promise) => promise !== ""));

test("keeps every promise that saved views rely on, or has a step for it", () => {
  expect(broken(promised, offered)).toEqual([]);
});

test("promises all that the catalogue offers", async () => {
  expect(broken(promised, offered)).toEqual([]);
  await expect(
    `${[...new Set([...promised, ...offered])].toSorted().join("\n")}\n`,
  ).toMatchFileSnapshot("./catalog-promises.txt");
});

const table = specs.find(({ name }) => name === "Table")!;
const { rows, ...tableData } = table.data!;
const changed = (change: Partial<ComponentSpec>) =>
  broken(componentPromises(table), componentPromises({ ...table, ...change }), []);

const state = (type: string) =>
  componentPromises({ ...table, state: { value: { type, holds: "" } } });

test("allows a state to take more, and finds a function that asks for more", () => {
  expect(broken(state("string | null"), state("string | null | number"), [])).toEqual([]);
  expect(broken(state("string | null"), state("string"), [])).toEqual([
    "Table/value | keeps | null",
  ]);
  expect(
    broken(functionPromises, [...functionPromises, line("formatNumber()/style", "takes", "value")]),
  ).toEqual(["formatNumber()/style is newly required"]);
});

test("finds each kind of change that would break a saved view", () => {
  const { caption, ...others } = table.data!;
  const size = { type: ["sm", "md"], default: "md" } as const;
  const before = componentPromises({ ...table, props: { size } });
  const after = (props: ComponentSpec["props"]) =>
    broken(before, componentPromises({ ...table, props }), []);
  expect(changed({ data: others })).toContain("Table/caption | takes | content");
  expect(
    changed({ data: { ...others, caption: { ...caption!, type: "number" } as DataSpec } }),
  ).toEqual(["Table/caption | takes | content"]);
  expect(
    changed({ data: { ...table.data, unit: { type: "string", required: true, holds: "" } } }),
  ).toEqual(["Table/unit is newly required"]);
  expect(changed({ data: { ...tableData, rows: { ...rows, most: 10 } as DataSpec } })).toEqual([
    "Table/rows | up to | 1000",
  ]);
  expect(after({ size: { type: ["sm", "lg"], default: "lg" } })).toEqual([
    'Table/size | takes | "md"',
    'Table/size | starts as | "md"',
  ]);
  expect(after({ size: { type: ["sm", "md", "lg"], default: "md" } })).toEqual([]);
  expect(broken(componentPromises(table), [], []).length).toBeGreaterThan(10);
});

const steps: readonly CatalogStep[] = [
  { level: 2, component: "Table", prop: "rows", becomes: "data" },
  { level: 2, component: "Table", prop: "columns/*/header", becomes: "label" },
  { level: 3, component: "Table", prop: "tone", option: "error", becomes: "danger" },
  { level: 3, component: "Table", prop: "size", wasDefault: "md" },
  { level: 3, component: "Table", becomes: "SimpleTable" },
];

test("accepts such a change once a step says what it became", () => {
  const { header, ...column } = (tableData["columns"] as { of: Record<string, DataSpec> }).of;
  const columns = { ...tableData["columns"], of: { ...column, label: header } } as DataSpec;
  const before = {
    ...table,
    props: {
      tone: { type: ["neutral", "error"], default: "neutral" },
      size: { type: ["sm", "md"], default: "md" },
    },
  } as const;
  const after = {
    ...table,
    name: "SimpleTable",
    data: { ...tableData, columns, data: rows! },
    props: {
      tone: { type: ["neutral", "danger"], default: "neutral" },
      size: { type: ["sm", "md"], default: "sm" },
    },
  } as const;
  const promises = [componentPromises(before), componentPromises(after)] as const;
  expect(broken(...promises, []).length).toBeGreaterThan(0);
  expect(broken(...promises, steps)).toEqual([]);
});

test("rewrites a component by the steps after the level it was saved at", () => {
  const saved = {
    id: "root",
    component: "Table",
    rows: { "@path": "/runs" },
    columns: [{ key: "a", header: "A" }],
    tone: "error",
  };
  expect(upgradeComponent(saved, 1, steps)).toEqual({
    id: "root",
    component: "SimpleTable",
    data: { "@path": "/runs" },
    columns: [{ key: "a", label: "A" }],
    tone: "danger",
    size: "md",
  });
  expect(upgradeComponent(saved, 2, steps)).toMatchObject({
    rows: { "@path": "/runs" },
    size: "md",
  });
  expect(upgradeComponent(saved, 3, steps)).toBe(saved);
});
