import "@culmen/css/filter-bar.css";
import { describeFilterBar, filterBarFixture } from "@culmen/conformance/filter-bar";
import type { GridFilter } from "@culmen/core/filter";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { FilterBar } from "./filter-bar.tsx";

describeFilterBar(({ class: className, ...props }, container) =>
  mount(<FilterBar {...filterBarFixture} {...props} className={className} />, container),
);

const text = () => document.querySelector(".culmen-filter-bar__text")!.textContent;

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

const hidden: GridFilter = { key: "hidden", operator: "is", values: ["x"] };

test("shows controlled filters and asks for a change without applying it", async () => {
  const onFiltersChange = vi.fn();
  const view = mountWith<readonly GridFilter[]>(
    filterBarFixture.defaultFilters,
    (filters) => (
      <FilterBar
        fields={filterBarFixture.fields}
        filters={filters}
        onFiltersChange={onFiltersChange}
      />
    ),
    document.body,
  );
  ({ dispose } = view);
  await userEvent.click(document.querySelector<HTMLElement>(".culmen-filter-bar__clear")!);
  expect(onFiltersChange.mock.calls.map(([next]) => next)).toEqual([[]]);
  expect(text()).toBe("Status is Todo or Done");
  const equal = [...filterBarFixture.defaultFilters, { ...hidden }];
  view.set(equal.map((filter) => ({ ...filter })));
  view.set(equal);
  await userEvent.click(document.querySelector<HTMLElement>(".culmen-filter-bar__clear")!);
  expect(onFiltersChange.mock.lastCall![0][0]).toBe(equal.at(-1));
  view.set([]);
  expect(text()).toBe("Status");
});

test("ignores a filter without a value and keeps one for a field it does not show", async () => {
  const onFiltersChange = vi.fn();
  const kept = { key: "team", operator: "is", values: ["Web"] } as const;
  dispose = mount(
    <FilterBar
      fields={filterBarFixture.fields}
      defaultFilters={[
        kept,
        { key: "points", operator: "at-least", values: [""] },
        ...filterBarFixture.defaultFilters,
      ]}
      onFiltersChange={onFiltersChange}
    />,
    document.body,
  );
  expect(document.querySelectorAll("[data-active]")).toHaveLength(1);
  await userEvent.click(document.querySelector<HTMLElement>(".culmen-filter-bar__remove")!);
  expect(onFiltersChange.mock.lastCall![0]).toContainEqual(kept);
});

test("clears only the fields it shows and applies a condition that needs no value", async () => {
  const onFiltersChange = vi.fn();
  const team: GridFilter = { key: "team", operator: "is", values: ["web"] };
  dispose = mount(
    <FilterBar
      fields={[{ key: "due", label: "Due", type: "date", operators: ["empty"] }]}
      defaultFilters={[team]}
      onFiltersChange={onFiltersChange}
    />,
    document.body,
  );
  await userEvent.click(document.querySelector<HTMLElement>(".culmen-filter-bar__trigger")!);
  expect(onFiltersChange.mock.lastCall?.[0]).toEqual([
    team,
    { key: "due", operator: "empty", values: [] },
  ]);
  await userEvent.keyboard("{Escape}");
  await userEvent.click(document.querySelector<HTMLElement>(".culmen-filter-bar__clear")!);
  expect(onFiltersChange.mock.lastCall?.[0]).toEqual([team]);
});

test("keeps showing the set filter in its editor when a change is refused", async () => {
  dispose = mount(
    <FilterBar {...filterBarFixture} onFiltersChange={(_filters, details) => details.cancel()} />,
    document.body,
  );
  await userEvent.click(document.querySelector<HTMLElement>(".culmen-filter-bar__trigger")!);
  const editor = document.querySelector<HTMLElement>(".culmen-filter-bar__editor")!;
  const condition = editor.querySelector("select")!;
  const choices = [...editor.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];
  await userEvent.selectOptions(condition, "is not");
  await userEvent.click(choices[2]!);
  await userEvent.click(choices[0]!);
  expect(condition.value).toBe("is");
  expect(choices.map((choice) => choice.checked)).toEqual([true, true, false]);
  expect(text()).toBe("Status is Todo or Done");
});
