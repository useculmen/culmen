import "@culmen/css/autocomplete.css";
import { autocompleteItems, describeAutocomplete } from "@culmen/conformance/autocomplete";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test } from "vitest";
import { userEvent } from "vitest/browser";
import { Autocomplete } from "./autocomplete.tsx";

const options = () =>
  [...document.querySelectorAll('[role="option"]')].map((option) => option.textContent);

describeAutocomplete((props, container) => {
  const dispose = render(() => <Autocomplete items={autocompleteItems} {...props} />, container);
  flush();
  return dispose;
});

test("keeps the typed text and focus while the suggestions change", async () => {
  const [items, setItems] = createSignal(["Designer"]);
  onTestFinished(render(() => <Autocomplete label="Job title" items={items()} />, document.body));
  flush();
  const input = document.querySelector("input")!;
  await userEvent.type(input, "de");
  setItems(["Developer", "Designer"]);
  flush();
  await userEvent.type(input, "v");
  expect(input.value).toBe("dev");
  expect(document.activeElement).toBe(input);
  setItems([]);
  flush();
  await expect.poll(() => document.querySelectorAll('[role="option"]').length).toBe(0);
  expect(input.value).toBe("dev");
});

test("searches for the text in the field when the suggestions open", async () => {
  const [value, setValue] = createSignal("High");
  const searched: string[] = [];
  onTestFinished(
    render(
      () => (
        <Autocomplete
          label="Street"
          value={value()}
          onValueChange={setValue}
          search={(text) => {
            searched.push(text);
            return Promise.resolve([`${text} Street`]);
          }}
        />
      ),
      document.body,
    ),
  );
  flush();
  await userEvent.click(document.querySelector("input")!);
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(options).toEqual(["High Street"]);
  await userEvent.keyboard("{Escape}");
  setValue("Station");
  flush();
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(options).toEqual(["Station Street"]);
  expect(searched).toEqual(["High", "Station"]);
  await userEvent.clear(document.querySelector("input")!);
  await expect.poll(options).toEqual([]);
  expect(document.body.textContent).not.toContain("No suggestions");
  await userEvent.keyboard("{Escape}{ArrowDown}");
  expect(document.querySelector("input")!.getAttribute("aria-expanded")).toBe("false");
});
