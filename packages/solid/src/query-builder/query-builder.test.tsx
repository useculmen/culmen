import "@culmen/css/query-builder.css";
import { describeQueryBuilder, queryBuilderFixture } from "@culmen/conformance/query-builder";
import type { FilterGroup } from "@culmen/core/filter";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { QueryBuilder, type QueryBuilderProps } from "./query-builder.tsx";

describeQueryBuilder((props, container) => {
  const dispose = render(() => <QueryBuilder {...queryBuilderFixture} {...props} />, container);
  flush();
  return dispose;
});

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

const show = (props: Partial<QueryBuilderProps>) => {
  dispose = render(() => <QueryBuilder {...queryBuilderFixture} {...props} />, document.body);
  flush();
};

const customer = () =>
  document.querySelector<HTMLInputElement>('.culmen-query-builder input[type="text"]')!;

test("keeps the caret and the text while fields and value are replaced", async () => {
  const [value, setValue] = createSignal<FilterGroup>(queryBuilderFixture.defaultValue);
  const [fields, setFields] = createSignal(queryBuilderFixture.fields);
  dispose = render(
    () => <QueryBuilder fields={fields()} value={value()} onValueChange={setValue} />,
    document.body,
  );
  flush();
  const input = customer();
  await userEvent.click(input);
  await userEvent.keyboard(" p");
  setFields(structuredClone(queryBuilderFixture.fields));
  setValue((current) => structuredClone(current));
  flush();
  await userEvent.keyboard("ole");
  expect(customer()).toBe(input);
  expect(document.activeElement).toBe(input);
  expect(input.value).toBe("north pole");
});

test("shows a controlled value until it changes", async () => {
  const onValueChange = vi.fn();
  show({ value: queryBuilderFixture.defaultValue, onValueChange });
  await userEvent.click(document.querySelector<HTMLElement>('[aria-label="Remove condition 1"]')!);
  flush();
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
