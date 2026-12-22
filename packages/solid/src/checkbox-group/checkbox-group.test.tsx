import "@culmen/css/checkbox-group.css";
import { checkboxGroupItems, describeCheckboxGroup } from "@culmen/conformance/checkbox-group";
import { render, type JSX } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test } from "vitest";
import { CheckboxGroup, type CheckboxGroupProps } from "./checkbox-group.tsx";

describeCheckboxGroup((props, container) => {
  const dispose = render(() => <CheckboxGroup {...props} items={checkboxGroupItems} />, container);
  flush();
  return dispose;
});

const group = { label: "Reach me by", name: "channel", required: true };

const mount = (view: () => JSX.Element) => {
  const form = document.body.appendChild(document.createElement("form"));
  const dispose = render(view, form);
  onTestFinished(() => {
    dispose();
    form.remove();
  });
  flush();
  const box = (value: string) => form.querySelector<HTMLInputElement>(`[value="${value}"]`)!;
  return { form, box, sent: () => new FormData(form).getAll("channel") };
};

test("keeps the picks and the focus when the items change, and counts only options on offer", () => {
  const [items, setItems] = createSignal<CheckboxGroupProps["items"]>([
    { value: "a", label: "A" },
    { value: "b", label: "B" },
  ]);
  const { form, box, sent } = mount(() => <CheckboxGroup {...group} items={items()} />);
  box("a").click();
  box("a").focus();
  setItems([
    { value: "a", label: "Alpha" },
    { value: "b", label: "Beta", disabled: true },
  ]);
  flush();
  expect(sent()).toEqual(["a"]);
  expect(form.textContent).toContain("Alpha");
  expect(document.activeElement).toBe(box("a"));
  expect(form.checkValidity()).toBe(true);
  setItems(["b", "d"]);
  flush();
  expect(sent()).toEqual([]);
  expect(form.checkValidity()).toBe(false);
  setItems(["a", "b"]);
  flush();
  expect(sent()).toEqual([]);
  expect(form.checkValidity()).toBe(false);
});

test("still asks for an option when the default names none that can be sent", () => {
  const items = [{ value: "a", label: "A", disabled: true }, "b"];
  expect(
    mount(() => (
      <CheckboxGroup {...group} items={items} defaultValue={["a", "gone"]} />
    )).form.checkValidity(),
  ).toBe(false);
});

test("shows a controlled value again after its form is reset", async () => {
  const { form, box } = mount(() => <CheckboxGroup {...group} items={["a", "b"]} value={["a"]} />);
  form.reset();
  await expect.poll(() => box("a").checked).toBe(true);
  expect(form.checkValidity()).toBe(true);
});

test("goes back to the default options when its form is reset", async () => {
  const { form, box, sent } = mount(() => (
    <CheckboxGroup {...group} items={["a", "b"]} defaultValue={["b"]} />
  ));
  box("a").click();
  box("b").click();
  form.reset();
  await new Promise((done) => setTimeout(done));
  flush();
  expect(sent()).toEqual(["b"]);
  expect(form.checkValidity()).toBe(true);
});

test("counts a default that arrives late", () => {
  const [defaultValue, setDefaultValue] = createSignal<string[]>();
  const { form, box } = mount(() => (
    <CheckboxGroup {...group} items={["a", "b"]} defaultValue={defaultValue()!} />
  ));
  expect(form.checkValidity()).toBe(false);
  setDefaultValue(["a"]);
  flush();
  expect(box("a").checked).toBe(true);
  expect(form.checkValidity()).toBe(true);
});

test("forgets a pick the app ignored when the app stops controlling the group", () => {
  const [value, setValue] = createSignal<string[] | undefined>([]);
  const { form, box, sent } = mount(() => (
    <CheckboxGroup {...group} items={["a", "b"]} value={value()!} />
  ));
  box("a").click();
  flush();
  setValue(undefined);
  flush();
  expect(sent()).toEqual([]);
  expect(form.checkValidity()).toBe(false);
});
