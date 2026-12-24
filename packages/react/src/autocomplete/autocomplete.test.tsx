import "@culmen/css/autocomplete.css";
import { autocompleteItems, describeAutocomplete } from "@culmen/conformance/autocomplete";
import { createRef, StrictMode, useState, type ReactNode } from "react";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Autocomplete } from "./autocomplete.tsx";

describeAutocomplete(({ class: className, ...props }, container) =>
  mount(<Autocomplete items={autocompleteItems} {...props} className={className} />, container),
);

const options = () =>
  [...document.querySelectorAll('[role="option"]')].map((option) => option.textContent);
const input = () => document.querySelector("input")!;

const show = <T,>(first: T, view: (given: T) => ReactNode, tag = "main") => {
  const container = document.body.appendChild(document.createElement(tag));
  const { dispose, set } = mountWith(first, view, container);
  onTestFinished(() => {
    dispose();
    container.remove();
  });
  return set;
};

test("keeps the typed text and focus while the suggestions change", async () => {
  const set = show(["Designer"], (items) => <Autocomplete label="Job title" items={items} />);
  await userEvent.type(input(), "de");
  set(["Developer", "Designer"]);
  await userEvent.type(input(), "v");
  expect(input().value).toBe("dev");
  expect(document.activeElement).toBe(input());
  set([]);
  await expect.poll(options).toEqual([]);
  expect(input().value).toBe("dev");
});

test("searches for the text in the field when the suggestions open", async () => {
  const searched: string[] = [];
  let setText: ((text: string) => void) | undefined;
  const Street = () => {
    const [value, setValue] = useState("High");
    setText = setValue;
    return (
      <Autocomplete
        label="Street"
        value={value}
        onValueChange={setValue}
        search={(text) => {
          searched.push(text);
          return Promise.resolve([`${text} Street`]);
        }}
      />
    );
  };
  show(null, () => (
    <StrictMode>
      <Street />
    </StrictMode>
  ));
  await userEvent.click(input());
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(options).toEqual(["High Street"]);
  await userEvent.keyboard("{Escape}");
  setText!("Station");
  await expect.poll(() => input().value).toBe("Station");
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(options).toEqual(["Station Street"]);
  expect(searched).toEqual(["High", "Station"]);
  await userEvent.clear(input());
  await expect.poll(options).toEqual([]);
  expect(document.body.textContent).not.toContain("No suggestions");
  await userEvent.keyboard("{Escape}{ArrowDown}");
  expect(input().getAttribute("aria-expanded")).toBe("false");
});

const cities = (label: string) => [
  { value: "a", label: "Berlin", group: "Germany" },
  { value: "b", label, group: "Germany" },
  { value: "c", label: "Bern", group: "Switzerland" },
];

test("draws no option again when the same suggestions arrive with one new label", async () => {
  const set = show(cities("Bonn"), (items) => <Autocomplete label="City" items={items} />);
  await userEvent.type(input(), "b");
  await expect.poll(options).toEqual(["Berlin", "Bonn", "Bern"]);
  const before = [...document.querySelectorAll('[role="option"]')];
  set(cities("Bochum"));
  await expect.poll(options).toEqual(["Berlin", "Bochum", "Bern"]);
  expect([...document.querySelectorAll('[role="option"]')]).toEqual(before);
  expect(before.every((option) => option.isConnected)).toBe(true);
});

test("shows no suggestions after a failed search", async () => {
  let isDown = false;
  show(null, () => (
    <Autocomplete
      label="Street"
      search={(text) =>
        isDown ? Promise.reject(new Error("offline")) : Promise.resolve([`${text} Street`])
      }
    />
  ));
  await userEvent.type(input(), "High");
  await expect.poll(options).toEqual(["High Street"]);
  isDown = true;
  await userEvent.type(input(), " St");
  await expect
    .poll(() => document.querySelector(".culmen-combobox__empty")!.textContent)
    .toContain("failed");
  expect(options()).toEqual([]);
});

const compose = (text: string, isComposing: boolean) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input(), text);
  input().dispatchEvent(
    new InputEvent("input", {
      bubbles: true,
      data: text,
      isComposing,
      inputType: "insertCompositionText",
    }),
  );
};

test("waits with a search until an input method has finished a word", async () => {
  const search = vi.fn(async (text: string) => [text]);
  show(null, () => <Autocomplete label="City" search={search} />);
  input().focus();
  input().dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
  compose("とう", true);
  await new Promise((resolve) => setTimeout(resolve, 400));
  expect(input().value).toBe("とう");
  expect(search).not.toHaveBeenCalled();
  compose("東京", true);
  input().dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "東京" }));
  await expect.poll(options).toEqual(["東京"]);
  expect(search).toHaveBeenCalledOnce();
});

test("goes back to its default when the form is reset, and undoes a refused change", async () => {
  let isRefused = false;
  const ref = createRef<HTMLInputElement>();
  show(
    null,
    () => (
      <Autocomplete
        ref={ref}
        label="Job title"
        name="title"
        items={["Designer"]}
        defaultValue="Baker"
        onValueChange={(_value, details) => isRefused && details.cancel()}
      />
    ),
    "form",
  );
  const form = document.querySelector("form")!;
  const title = () => new FormData(form).get("title");
  expect(ref.current).toBe(input());
  await userEvent.type(input(), "s");
  expect(title()).toBe("Bakers");
  form.reset();
  await expect.poll(title).toBe("Baker");
  isRefused = true;
  await userEvent.type(input(), "s");
  expect(input().value).toBe("Baker");
});

test("does not search for text whose change the app cancels", async () => {
  const search = vi.fn(async () => autocompleteItems);
  show(null, () => (
    <Autocomplete label="City" search={search} onValueChange={(_, details) => details.cancel()} />
  ));
  await userEvent.type(input(), "Os");
  await new Promise((resolve) => setTimeout(resolve, 500));
  expect(input().value).toBe("");
  expect(search).not.toHaveBeenCalled();
});
