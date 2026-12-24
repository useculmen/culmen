import "@culmen/css/query-builder.css";
import { describeQueryBuilder, queryBuilderFixture } from "@culmen/conformance/query-builder";
import type { FilterGroup } from "@culmen/core/filter";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { QueryBuilder } from "./query-builder.tsx";
import type { QueryBuilderProps } from "./types.ts";

vi.mock("../native-select/native-select.tsx", { spy: true });
vi.mock("../text-field/text-field.tsx", { spy: true });

describeQueryBuilder(({ class: className, ...props }, container) =>
  mount(<QueryBuilder {...queryBuilderFixture} {...props} className={className} />, container),
);

let dispose = () => {};

afterEach(() => {
  dispose();
  dispose = () => {};
  document.body.replaceChildren();
});

const show = (props: Partial<QueryBuilderProps>) => {
  dispose = mount(<QueryBuilder {...queryBuilderFixture} {...props} />, document.body);
};

const customer = () =>
  document.querySelector<HTMLInputElement>('.culmen-query-builder input[type="text"]')!;

test("keeps the caret and the text while fields and value are replaced", async () => {
  let given: { value: FilterGroup; fields: QueryBuilderProps["fields"] } = {
    value: queryBuilderFixture.defaultValue,
    fields: queryBuilderFixture.fields,
  };
  const mounted = mountWith(
    given,
    ({ value, fields }) => (
      <QueryBuilder
        fields={fields}
        value={value}
        onValueChange={(next) => {
          given = { ...given, value: next };
          mounted.set(given);
        }}
      />
    ),
    document.body,
  );
  dispose = mounted.dispose;
  const input = customer();
  await userEvent.click(input);
  await userEvent.keyboard(" p");
  given = { value: structuredClone(given.value), fields: structuredClone(given.fields) };
  mounted.set(given);
  await userEvent.keyboard("ole");
  expect(customer()).toBe(input);
  expect(document.activeElement).toBe(input);
  expect(input.value).toBe("north pole");
});

test("shows a controlled value until it changes", async () => {
  const onValueChange = vi.fn();
  show({ value: queryBuilderFixture.defaultValue, onValueChange });
  await userEvent.click(document.querySelector<HTMLElement>('[aria-label="Remove condition 1"]')!);
  expect(onValueChange).toHaveBeenCalledOnce();
  expect(document.querySelectorAll(".culmen-query-builder__rule")).toHaveLength(3);
});

test("stops offering groups at the deepest level", () => {
  show({ maxLevels: 2 });
  const labels = [...document.querySelectorAll("button")].map((button) => button.textContent);
  expect(labels.filter((label) => label.includes("Add group"))).toHaveLength(1);
});

test("keeps a condition on a field it does not know", () => {
  show({
    value: { match: "all", rules: [{ key: "team", operator: "is", values: ["Web"] }] },
  });
  expect(
    document.querySelector<HTMLSelectElement>(".culmen-query-builder__rule select")!.value,
  ).toBe("team");
  expect(customer().value).toBe("Web");
});

test.each(["1.05", "-5.5", "0.001"])("keeps %s as it is typed", async (typed) => {
  const onValueChange = vi.fn();
  show({
    defaultValue: { match: "all", rules: [{ key: "total", operator: "at-least", values: [] }] },
    onValueChange,
  });
  const input = document.querySelector<HTMLInputElement>('input[type="number"]')!;
  await userEvent.click(input);
  await userEvent.keyboard(typed);
  expect(input.value).toBe(typed);
  expect(onValueChange.mock.lastCall![0].rules[0].values).toEqual([typed]);
});

test.each([
  ["-3", "-3"],
  [".5", ".5"],
  ["2e3", "2e3"],
])("keeps %s when it is typed over another number", async (typed, value) => {
  const onValueChange = vi.fn();
  show({
    defaultValue: { match: "all", rules: [{ key: "total", operator: "at-least", values: ["5"] }] },
    onValueChange,
  });
  const input = document.querySelector<HTMLInputElement>('input[type="number"]')!;
  input.select();
  await userEvent.keyboard(typed);
  expect(input.value).toBe(value);
  expect(onValueChange.mock.lastCall![0].rules[0].values).toEqual([value]);
});

test("shows and keeps every value of a condition on text", async () => {
  const onValueChange = vi.fn();
  show({
    defaultValue: {
      match: "all",
      rules: [{ key: "customer", operator: "is", values: ["a", "b"] }],
    },
    onValueChange,
  });
  await userEvent.type(customer(), "c");
  expect(onValueChange.mock.lastCall![0].rules[0].values).toEqual(["ac", "b"]);
});

test("does not announce an addition that was not taken", async () => {
  show({ value: queryBuilderFixture.defaultValue });
  await userEvent.click(document.querySelector<HTMLElement>(".culmen-query-builder__add")!);
  expect(document.querySelector(".culmen-query-builder__status")!.textContent).toBe("");
});

test("draws only the condition that is edited", async () => {
  show({});
  const input = customer();
  await userEvent.click(input);
  vi.mocked(NativeSelect).mockClear();
  vi.mocked(TextField).mockClear();
  await userEvent.keyboard("s");
  expect(input.value).toBe("norths");
  expect(vi.mocked(NativeSelect).mock.calls.map(([props]) => props.value)).toEqual([
    "customer",
    "contains",
  ]);
  expect(vi.mocked(TextField).mock.calls.map(([props]) => props.value)).toEqual(["norths"]);
});
