import { changedBy, type ChangeDetails, type ComponentSpec } from "@culmen/core";
import type { A2uiSurface as A2uiSurfaceModel, A2uiValue } from "@culmen/core/adapters/a2ui";
import { createA2uiCatalog, culmenCatalogId } from "@culmen/core/adapters/a2ui-catalog";
import type { A2uiComponent } from "@culmen/core/adapters/a2ui-messages";
import { a2uiSlots } from "@culmen/core/adapters/a2ui-props";
import { writeA2uiData } from "@culmen/core/adapters/a2ui";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { A2uiSurface } from "../a2ui-surface/a2ui-surface.tsx";
import { culmenCatalogs } from "./a2ui-catalog.tsx";
import { culmenComponents } from "./components.ts";

const specs = Object.values(
  import.meta.glob<ComponentSpec>("../../../core/src/specs/*.ts", {
    eager: true,
    import: "default",
  }),
);
const listed = Object.keys(createA2uiCatalog(specs).components);

let dispose: (() => void) | undefined;
afterEach(() => {
  dispose?.();
  document.body.replaceChildren();
});

const mount = (components: A2uiComponent[], start: A2uiValue, refuse = false) => {
  const container = document.body.appendChild(document.createElement("div"));
  const [data, setData] = createSignal<A2uiValue>(start);
  const onDataChange = vi.fn((path: string, value: A2uiValue, details: ChangeDetails) => {
    if (refuse) details.cancel();
    else setData((before) => writeA2uiData(before, path, value));
  });
  const surface = (): A2uiSurfaceModel => ({
    id: "s",
    catalogId: culmenCatalogId,
    sendDataModel: false,
    data: data(),
    components: Object.fromEntries(components.map((component) => [component.id, component])),
  });
  dispose = render(
    () => <A2uiSurface surface={surface()} catalogs={culmenCatalogs} onDataChange={onDataChange} />,
    container,
  );
  flush();
  return { container, onDataChange };
};

test("draws every component that the catalog lists, with the children its spec names", () => {
  expect(Object.keys(culmenComponents).toSorted()).toEqual(listed.toSorted());
  const slots = Object.fromEntries(specs.map((spec) => [spec.name, a2uiSlots(spec)]));
  for (const [name, entry] of Object.entries(culmenComponents))
    expect([name, entry.slots ?? []]).toEqual([name, slots[name]]);
});

const labeledByChildren = ["Button", "Checkbox", "Switch", "Toggle"];

test.each(listed)("draws %s from an agent's description", async (name) => {
  const { container } = mount(
    [
      {
        id: "root",
        component: name,
        ...(labeledByChildren.includes(name) ? { children: "Seat" } : { label: "Seat" }),
        events: [{ id: "a", title: "Seat", time: "2026-10-14T09:00:00Z" }],
        items: [{ value: "a", label: "Window" }],
        value: { "@path": "/value" },
      },
    ],
    {},
  );
  await expect.poll(() => container.querySelector(".culmen-a2ui-surface__pending")).toBeNull();
  expect(container.textContent).toContain("Seat");
  expect(
    container.querySelector("button, input, select, textarea, [role=combobox], .culmen-timeline"),
  ).not.toBeNull();
});

const field = {
  id: "root",
  component: "InputGroup",
  label: "Site",
  end: "check",
  value: { "@path": "/site" },
  "@checks": [
    {
      condition: { "@call": "required", args: { value: { "@path": "/site" } } },
      message: "Add it",
    },
  ],
};
const check = { id: "check", component: "Checkbox", children: "Public", checked: true };

test("writes an edit to the data, keeps focus and shows what a check says", async () => {
  const { container, onDataChange } = mount([field, check], { site: "a" });
  await expect.poll(() => container.querySelectorAll("input").length).toBe(2);
  const input = container.querySelector<HTMLInputElement>("input:not([type=checkbox])")!;
  await userEvent.type(input, "bc");
  expect(container.querySelector("input:not([type=checkbox])")).toBe(input);
  expect(document.activeElement).toBe(input);
  expect(input.value).toBe("abc");
  expect(onDataChange.mock.lastCall!.slice(0, 2)).toEqual(["/site", "abc"]);
  expect(changedBy(onDataChange.mock.lastCall![2])).toBe("person");
  await userEvent.clear(input);
  await expect.poll(() => container.textContent).toContain("Add it");
  const box = container.querySelector<HTMLInputElement>("input[type=checkbox]")!;
  await userEvent.click(box);
  expect(box.checked).toBe(false);
});

test("puts back an edit that the app refuses", async () => {
  const { container } = mount([field, check], { site: "a" }, true);
  await expect.poll(() => container.querySelectorAll("input").length).toBe(2);
  const input = container.querySelector<HTMLInputElement>("input:not([type=checkbox])")!;
  await userEvent.type(input, "b");
  expect(input.value).toBe("a");
});
