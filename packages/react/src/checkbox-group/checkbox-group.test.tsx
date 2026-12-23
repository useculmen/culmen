import "@culmen/css/checkbox-group.css";
import { checkboxGroupItems, describeCheckboxGroup } from "@culmen/conformance/checkbox-group";
import type { ReactNode } from "react";
import { expect, onTestFinished, test } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { CheckboxGroup } from "./checkbox-group.tsx";
import type { CheckboxGroupProps } from "./types.ts";

describeCheckboxGroup(({ class: className, ...props }, container) =>
  mount(<CheckboxGroup {...props} items={checkboxGroupItems} className={className} />, container),
);

const group = { label: "Reach me by", name: "channel", required: true };

const inForm = <T,>(first: T, view: (given: T) => ReactNode) => {
  const form = document.body.appendChild(document.createElement("form"));
  const { dispose, set } = mountWith(first, view, form);
  onTestFinished(() => {
    dispose();
    form.remove();
  });
  const box = (value: string) => form.querySelector<HTMLInputElement>(`[value="${value}"]`)!;
  return { form, set, box, sent: () => new FormData(form).getAll("channel") };
};

test("keeps the picks and the focus when the items change, and counts only options on offer", async () => {
  const { form, set, box, sent } = inForm<CheckboxGroupProps["items"]>(["a", "b"], (items) => (
    <CheckboxGroup {...group} items={items} />
  ));
  await userEvent.click(box("a"));
  set([
    { value: "a", label: "Alpha" },
    { value: "b", label: "Beta", disabled: true },
  ]);
  expect(sent()).toEqual(["a"]);
  expect(form.textContent).toContain("Alpha");
  expect(document.activeElement).toBe(box("a"));
  expect(form.checkValidity()).toBe(true);
  set(["b", "d"]);
  expect(sent()).toEqual([]);
  expect(form.checkValidity()).toBe(false);
  set(["a", "b"]);
  expect(sent()).toEqual([]);
  expect(form.checkValidity()).toBe(false);
});

test("goes to a default that arrived late on a reset, and asks for an option it can send", async () => {
  const items = [{ value: "a", label: "A", disabled: true }, "b"];
  const { form, set, sent } = inForm(["a", "gone"], (defaultValue) => (
    <CheckboxGroup {...group} items={items} defaultValue={defaultValue} />
  ));
  expect(form.checkValidity()).toBe(false);
  set(["b"]);
  form.reset();
  await expect.poll(sent).toEqual(["b"]);
  await expect.poll(() => form.checkValidity()).toBe(true);
});

test.each([
  ["its default", { defaultValue: ["b"] }],
  ["the value the app gives", { value: ["b"] }],
])("goes back to %s when its form is reset", async (_name, given) => {
  const { form, box, sent } = inForm(given, (props) => (
    <CheckboxGroup {...group} items={["a", "b"]} {...props} />
  ));
  await userEvent.click(box("a"));
  await userEvent.click(box("b"));
  form.reset();
  await expect.poll(sent).toEqual(["b"]);
  expect(form.checkValidity()).toBe(true);
  await userEvent.click(box("a"));
  expect(sent()).toEqual("value" in given ? ["b"] : ["a", "b"]);
});
