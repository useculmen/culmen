import "@culmen/css/field.css";
import "@culmen/css/combobox.css";
import { comboboxItems, describeCombobox } from "@culmen/conformance/combobox";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test } from "vitest";
import { userEvent } from "vitest/browser";
import { Combobox } from "./combobox.tsx";

describeCombobox((props, container) => {
  const dispose = render(() => <Combobox<boolean> items={comboboxItems} {...props} />, container);
  flush();
  return dispose;
});

test("keeps the label of a chosen item that leaves the items", () => {
  const [items, setItems] = createSignal(["Lisbon", { value: "osl", label: "Oslo" }]);
  const dispose = render(
    () => <Combobox label="City" items={items()} defaultValue="osl" />,
    document.body,
  );
  onTestFinished(dispose);
  flush();
  const input = document.querySelector<HTMLInputElement>(".culmen-combobox__input")!;
  expect(input.value).toBe("Oslo");
  setItems(["Lisbon"]);
  flush();
  expect(input.value).toBe("Oslo");
});

test("goes back to the chosen label when someone types and gives up", async () => {
  const [items, setItems] = createSignal([{ value: "osl", label: "Oslo" }]);
  const dispose = render(
    () => <Combobox label="City" items={items()} defaultValue="osl" />,
    document.body,
  );
  onTestFinished(dispose);
  flush();
  const input = document.querySelector<HTMLInputElement>(".culmen-combobox__input")!;
  await userEvent.fill(input, "Os");
  await userEvent.tab();
  await expect.poll(() => input.value).toBe("Oslo");
  setItems([{ value: "osl", label: "Oslo, Norway" }]);
  flush();
  expect(input.value).toBe("Oslo, Norway");
});

const cities = (label: string) => [
  { value: "a", label: "Berlin", group: "Germany" },
  { value: "b", label, group: "Germany" },
  { value: "c", label: "Bern", group: "Switzerland" },
];

const options = () => [...document.querySelectorAll('[role="option"]')];

test("draws no option again when one label changes", async () => {
  const [items, setItems] = createSignal(cities("Bonn"));
  onTestFinished(render(() => <Combobox label="City" items={items()} />, document.body));
  flush();
  await userEvent.click(document.querySelector(".culmen-combobox__input")!);
  await expect.poll(() => options().length).toBe(3);
  const before = options();
  setItems(cities("Bochum"));
  flush();
  expect(options().map((option) => option.textContent)).toEqual(["Berlin", "Bochum", "Bern"]);
  expect(options()).toEqual(before);
  expect(before.every((option) => option.isConnected)).toBe(true);
});
