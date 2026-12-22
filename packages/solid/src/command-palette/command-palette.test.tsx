import "@culmen/css/command-palette.css";
import { commandPaletteItems, describeCommandPalette } from "@culmen/conformance/command-palette";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { CommandPalette } from "./command-palette.tsx";

describeCommandPalette((props, container) => {
  const dispose = render(
    () => <CommandPalette {...props} items={commandPaletteItems} />,
    container,
  );
  flush();
  return dispose;
});

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

const visible = () =>
  [...document.querySelectorAll<HTMLElement>('[role="option"]:not([hidden])')].map(
    (option) => option.firstChild!.textContent,
  );

test("filters the list from defaultQuery when it opens", async () => {
  dispose = render(
    () => <CommandPalette items={commandPaletteItems} defaultOpen defaultQuery="settings" />,
    document.body,
  );
  flush();
  await expect.poll(visible).toEqual(["Open settings"]);
});

test("reports typing through onQueryChange and follows a controlled query", async () => {
  const onQueryChange = vi.fn();
  const [query, setQuery] = createSignal("");
  dispose = render(
    () => (
      <CommandPalette
        items={commandPaletteItems}
        defaultOpen
        query={query()}
        onQueryChange={onQueryChange}
      />
    ),
    document.body,
  );
  flush();
  await expect.poll(() => document.querySelector('[role="combobox"]')).not.toBeNull();
  await userEvent.type(document.querySelector<HTMLElement>('[role="combobox"]')!, "s");
  await expect.poll(() => onQueryChange.mock.calls[0]?.[0]).toBe("s");
  expect(visible()).toContain("Go home");
  setQuery("settings");
  flush();
  await expect.poll(visible).toEqual(["Open settings"]);
});

const labelStart = (option: Element) => {
  const range = document.createRange();
  range.selectNodeContents([...option.childNodes].findLast((node) => node.textContent !== "")!);
  return range.getBoundingClientRect().left;
};

test("draws a search icon and lines up commands with and without an icon", async () => {
  dispose = render(
    () => (
      <CommandPalette
        items={[
          { value: "home", label: "Go home", icon: "home" },
          { value: "settings", label: "Open settings" },
        ]}
        defaultOpen
      />
    ),
    document.body,
  );
  flush();
  await expect.poll(() => document.querySelectorAll('[role="option"]').length).toBe(2);
  const icon = document.querySelector(".culmen-command-palette__search .culmen-icon")!;
  expect(icon).toHaveAttribute("aria-hidden", "true");
  const [home, settings] = [...document.querySelectorAll('[role="option"]')];
  await expect.poll(() => labelStart(settings!) - labelStart(home!)).toBeCloseTo(0, 0);
});

test("a refused query leaves the typed text and the list as they were", async () => {
  dispose = render(
    () => (
      <CommandPalette
        items={commandPaletteItems}
        defaultOpen
        defaultQuery="set"
        onQueryChange={(query, details) => query.includes("z") && details.cancel()}
      />
    ),
    document.body,
  );
  flush();
  await expect.poll(visible).toEqual(["Open settings"]);
  const input = document.querySelector<HTMLInputElement>('[role="combobox"]')!;
  input.focus();
  input.setSelectionRange(3, 3);
  await userEvent.keyboard("zt");
  await expect.poll(() => input.value).toBe("sett");
  expect(visible()).toEqual(["Open settings"]);
});
