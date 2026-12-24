import "@culmen/css/autocomplete.css";
import { autocompleteItems, describeAutocomplete } from "@culmen/conformance/autocomplete";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test, vi } from "vitest";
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

const cities = (label: string) => [
  { value: "a", label: "Berlin", group: "Germany" },
  { value: "b", label, group: "Germany" },
  { value: "c", label: "Bern", group: "Switzerland" },
];

test("draws no option again when the same suggestions arrive with one new label", async () => {
  const [items, setItems] = createSignal(cities("Bonn"));
  onTestFinished(render(() => <Autocomplete label="City" items={items()} />, document.body));
  flush();
  await userEvent.type(document.querySelector("input")!, "b");
  await expect.poll(options).toEqual(["Berlin", "Bonn", "Bern"]);
  const before = [...document.querySelectorAll('[role="option"]')];
  setItems(cities("Bochum"));
  flush();
  await expect.poll(options).toEqual(["Berlin", "Bochum", "Bern"]);
  expect([...document.querySelectorAll('[role="option"]')]).toEqual(before);
  expect(before.every((option) => option.isConnected)).toBe(true);
});

test("shows no suggestions after a failed search", async () => {
  let isDown = false;
  onTestFinished(
    render(
      () => (
        <Autocomplete
          label="Street"
          search={(text) =>
            isDown ? Promise.reject(new Error("offline")) : Promise.resolve([`${text} Street`])
          }
        />
      ),
      document.body,
    ),
  );
  flush();
  const input = document.querySelector("input")!;
  await userEvent.type(input, "High");
  await expect.poll(options).toEqual(["High Street"]);
  isDown = true;
  await userEvent.type(input, " St");
  await expect
    .poll(() => document.querySelector(".culmen-combobox__empty")!.textContent)
    .toContain("failed");
  expect(options()).toEqual([]);
});

test("waits with a search until an input method has finished a word", async () => {
  const search = vi.fn(async (text: string) => [text]);
  onTestFinished(render(() => <Autocomplete label="City" search={search} />, document.body));
  flush();
  const input = document.querySelector("input")!;
  const compose = (text: string) => {
    input.value = text;
    input.dispatchEvent(
      new InputEvent("input", {
        bubbles: true,
        data: text,
        isComposing: true,
        inputType: "insertCompositionText",
      }),
    );
  };
  input.focus();
  input.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
  compose("とう");
  await new Promise((resolve) => setTimeout(resolve, 400));
  expect(search).not.toHaveBeenCalled();
  compose("東京");
  input.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "東京" }));
  await expect.poll(options).toEqual(["東京"]);
  expect(search).toHaveBeenCalledOnce();
});
