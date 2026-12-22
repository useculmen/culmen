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
