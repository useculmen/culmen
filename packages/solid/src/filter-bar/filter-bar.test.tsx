import "@culmen/css/filter-bar.css";
import { describeFilterBar, filterBarFixture } from "@culmen/conformance/filter-bar";
import type { GridFilter } from "@culmen/core/filter";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { FilterBar } from "./filter-bar.tsx";

describeFilterBar((props, container) => {
  const dispose = render(() => <FilterBar {...filterBarFixture} {...props} />, container);
  flush();
  return dispose;
});

const text = () => document.querySelector(".culmen-filter-bar__text")!.textContent;

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

test("shows controlled filters and asks for a change without applying it", async () => {
  const [filters, setFilters] = createSignal<readonly GridFilter[]>(
    filterBarFixture.defaultFilters,
  );
  const onFiltersChange = vi.fn();
  dispose = render(
    () => (
      <FilterBar
        fields={filterBarFixture.fields}
        filters={filters()}
        onFiltersChange={onFiltersChange}
      />
    ),
    document.body,
  );
  flush();
  await userEvent.click(document.querySelector<HTMLElement>(".culmen-filter-bar__clear")!);
  expect(onFiltersChange.mock.calls.map(([next]) => next)).toEqual([[]]);
  expect(text()).toBe("Status is Todo or Done");
  setFilters([]);
  flush();
  expect(text()).toBe("Status");
});

test("ignores a filter without a value and keeps one for a field it does not show", async () => {
  const onFiltersChange = vi.fn();
  const kept = { key: "team", operator: "is", values: ["Web"] } as const;
  dispose = render(
    () => (
      <FilterBar
        fields={filterBarFixture.fields}
        defaultFilters={[
          kept,
          { key: "points", operator: "at-least", values: [""] },
          ...filterBarFixture.defaultFilters,
        ]}
        onFiltersChange={onFiltersChange}
      />
    ),
    document.body,
  );
  flush();
  expect(document.querySelectorAll("[data-active]")).toHaveLength(1);
  await userEvent.click(document.querySelector<HTMLElement>(".culmen-filter-bar__remove")!);
  expect(onFiltersChange.mock.lastCall![0]).toContainEqual(kept);
});

test("clears only the fields it shows and applies a condition that needs no value", async () => {
  const onFiltersChange = vi.fn();
  const team: GridFilter = { key: "team", operator: "is", values: ["web"] };
  dispose = render(
    () => (
      <FilterBar
        fields={[{ key: "due", label: "Due", type: "date", operators: ["empty"] }]}
        defaultFilters={[team]}
        onFiltersChange={onFiltersChange}
      />
    ),
    document.body,
  );
  flush();
  await userEvent.click(document.querySelector<HTMLElement>(".culmen-filter-bar__trigger")!);
  flush();
  expect(onFiltersChange.mock.lastCall?.[0]).toEqual([
    team,
    { key: "due", operator: "empty", values: [] },
  ]);
  await userEvent.keyboard("{Escape}");
  flush();
  await userEvent.click(document.querySelector<HTMLElement>(".culmen-filter-bar__clear")!);
  expect(onFiltersChange.mock.lastCall?.[0]).toEqual([team]);
});

test("keeps showing the set filter in its editor when a change is refused", async () => {
  dispose = render(
    () => (
      <FilterBar {...filterBarFixture} onFiltersChange={(_filters, details) => details.cancel()} />
    ),
    document.body,
  );
  flush();
  await userEvent.click(document.querySelector<HTMLElement>(".culmen-filter-bar__trigger")!);
  flush();
  const editor = document.querySelector<HTMLElement>(".culmen-filter-bar__editor")!;
  const condition = editor.querySelector("select")!;
  const choices = [...editor.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];
  await userEvent.selectOptions(condition, "is not");
  await userEvent.click(choices[2]!);
  await userEvent.click(choices[0]!);
  flush();
  expect(condition.value).toBe("is");
  expect(choices.map((choice) => choice.checked)).toEqual([true, true, false]);
  expect(text()).toBe("Status is Todo or Done");
});
