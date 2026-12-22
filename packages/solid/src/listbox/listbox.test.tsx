import "@culmen/css/listbox.css";
import { describeListbox, listboxItems } from "@culmen/conformance/listbox";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test } from "vitest";
import { userEvent } from "vitest/browser";
import { Listbox } from "./listbox.tsx";

describeListbox((props, container) => {
  const dispose = render(() => <Listbox<boolean> items={listboxItems} {...props} />, container);
  flush();
  return dispose;
});

const options = () => [...document.querySelectorAll<HTMLElement>('[role="option"]')];
const picked = () =>
  options()
    .filter((option) => option.ariaSelected === "true")
    .map((option) => option.textContent);

test("keeps focus and the choice while its items change, down to an empty list", async () => {
  const [items, setItems] = createSignal([...listboxItems]);
  onTestFinished(
    render(() => <Listbox label="Time zone" items={items()} defaultValue="utc" />, document.body),
  );
  flush();
  await userEvent.click(options()[1]!);
  setItems([
    { value: "gmt", label: "London" },
    { value: "cet", label: "Berlin" },
  ]);
  flush();
  expect(picked()).toEqual(["Berlin"]);
  expect(document.activeElement).toBe(options()[1]);
  setItems([{ value: "gmt", label: "London" }]);
  flush();
  expect(picked()).toEqual([]);
  await userEvent.keyboard("{ArrowDown}");
  setItems([]);
  flush();
  expect(options()).toEqual([]);
});
