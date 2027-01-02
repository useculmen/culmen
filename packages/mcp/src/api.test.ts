import { basename, dirname } from "node:path";
import { stateProps } from "@culmen/core";
import { describe, expect, test } from "vitest";
import { missingProps } from "../scripts/missing-props.ts";
import { declaringId } from "./api.ts";
import { frameworks, loadCatalog } from "./catalog.ts";
import { page } from "./docs.ts";

const sources = Object.keys(
  import.meta.glob(["../../{solid,react}/src/**/*.{ts,tsx}", "!**/*.{test,stories,test-d}.*"], {
    eager: true,
    query: "?raw",
    import: "default",
  }),
);

const catalog = await loadCatalog();

const withoutElement = [
  "AlertDialog.Root",
  "Dialog.Root",
  "Drawer.Root",
  "HoverCard.Root",
  "Menu.Root",
  "Menu.Sub",
  "Menubar.Menu",
  "Menubar.Sub",
  "Popover.Root",
  "Sidebar.Selection",
  "Tooltip.Root",
];

test("every prop that Culmen declares has a sentence in the spec of its component", () => {
  const lines = Array.from(
    missingProps(catalog),
    ([id, props]) => `${id}: ${[...props.keys()].join(", ")}`,
  );
  expect(lines, "add them to `other` in packages/core/src/specs/<name>.ts").toEqual([]);
});

test("other describes only real props that nothing else in the spec describes", () => {
  const used = catalog.flatMap(({ id, api }) =>
    frameworks.flatMap((framework) =>
      (api[framework] ?? []).flatMap(({ props }) =>
        props.flatMap((prop) => [`${id}.${prop.name}`, `${declaringId(prop)}.${prop.name}`]),
      ),
    ),
  );
  const real = new Set(used);
  const wrong = catalog.flatMap(({ id, spec: { other, props, data, state } }) => {
    const described = new Set([
      ...Object.keys({ ...props, ...data }),
      ...Object.keys(state ?? {}).flatMap((name) => Object.values(stateProps(name))),
    ]);
    return Object.keys(other ?? {}).flatMap((name) => [
      ...(real.has(`${id}.${name}`) ? [] : [`${id}: ${name} is not a prop`]),
      ...(described.has(name) ? [`${id}: ${name} is described twice`] : []),
    ]);
  });
  expect(wrong).toEqual([]);
});

describe.each(frameworks)("the props of %s", (framework) => {
  const entries = catalog.filter(({ examples }) => examples[framework] !== undefined);

  test("are read for every component with an entry", () => {
    const folders = sources
      .filter((file) => file.includes(`/${framework}/`) && basename(file) === "index.ts")
      .map((file) => basename(dirname(file)));
    const ids = entries.map(({ id }) => id).filter((id) => folders.includes(id));
    expect(ids.length).toBeGreaterThan(70);
    expect(entries.filter(({ id, api }) => ids.includes(id) && !api[framework]?.length)).toEqual(
      [],
    );
  });

  test("are all on the page of their component, part by part", () => {
    const universal = new Set(["children", "class", "className", "ref", "style"]);
    const lost = entries.flatMap((entry) => {
      const markdown = page(catalog, entry, undefined, framework);
      return (entry.api[framework] ?? []).flatMap(({ name: part, props }) => [
        ...(markdown.includes(`### ${part}\n`) || markdown.includes(`\`${part}\``)
          ? []
          : [`${entry.id}: ${part}`]),
        ...props
          .filter(({ name }) => !universal.has(name))
          .filter(
            ({ name }) => !["`", "?: ", ": "].some((end) => markdown.includes(`\`${name}${end}`)),
          )
          .map(({ name }) => `${entry.id}: ${part} ${name}`),
      ]);
    });
    expect(lost).toEqual([]);
  });

  test("let every part with an element take its attributes", () => {
    const refusing = entries.flatMap(({ api }) =>
      (api[framework] ?? []).flatMap(({ name, attributes }) => (attributes ? [] : [name])),
    );
    expect(refusing.toSorted()).toEqual(withoutElement);
  });
});

test("Dialog's page shows which part takes size", () => {
  const dialog = catalog.find(({ id }) => id === "dialog")!;
  const [, content] = page(catalog, dialog, ["api"]).split("### Dialog.Content\n");
  expect(content?.split("###")[0]).toContain("- Props: `size`");
});

test.each(frameworks)("no part in %s takes the render prop of UI SDK", (framework) => {
  const taking = catalog
    .flatMap(({ api }) => api[framework] ?? [])
    .filter(({ props }) => props.some(({ name }) => name === "render"));
  expect(taking.map(({ name }) => name)).toEqual([]);
});
