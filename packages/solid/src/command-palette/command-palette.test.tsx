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

const palette = () => document.querySelector(".culmen-command-palette:popover-open");

test("opens in the middle of the screen", async () => {
  dispose = render(() => <CommandPalette items={commandPaletteItems} defaultOpen />, document.body);
  flush();
  await expect.poll(palette).not.toBeNull();
  const { left, right } = palette()!.getBoundingClientRect();
  expect(left).toBeGreaterThan(0);
  expect(left).toBeCloseTo(document.documentElement.clientWidth - right, 0);
});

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

const count = () => document.querySelectorAll('[role="option"]').length;

const highlighted = () => document.querySelector<HTMLElement>("[data-highlighted]");

test("renders a long list in steps, and reaches every command by typing, arrows and scrolling", async () => {
  const items = [
    {
      type: "group",
      label: "Issues",
      items: Array.from({ length: 1000 }, (_, index) => ({
        value: `issue-${index}`,
        label: `Issue ${index}`,
      })),
    },
  ] as const;
  dispose = render(() => <CommandPalette items={items} defaultOpen />, document.body);
  flush();
  await expect.poll(count).toBe(50);
  const first = document.querySelector('[role="option"]')!;
  expect(first).toHaveAttribute("aria-setsize", "1000");
  document.querySelector<HTMLElement>('[role="combobox"]')!.focus();
  for (let press = 0; press < 60; press++) await userEvent.keyboard("{ArrowDown}");
  await expect.poll(() => highlighted()?.textContent).toBe("Issue 60");
  const list = document.querySelector<HTMLElement>('[role="listbox"]')!;
  await expect
    .poll(() => {
      const row = highlighted()!.getBoundingClientRect();
      const box = list.getBoundingClientRect();
      return row.top >= box.top && row.bottom <= box.bottom;
    })
    .toBe(true);
  const before = count();
  list.scrollTop = list.scrollHeight;
  await expect.poll(count).toBeGreaterThan(before);
  await userEvent.keyboard("issue 987");
  await expect.poll(() => visible()[0]).toBe("Issue 987");
});

test("wraps from the first command to the last one of a long list", async () => {
  const items = Array.from({ length: 200 }, (_, index) => `Command ${index}`);
  dispose = render(() => <CommandPalette items={items} defaultOpen />, document.body);
  flush();
  await expect.poll(count).toBe(50);
  document.querySelector<HTMLElement>('[role="combobox"]')!.focus();
  await userEvent.keyboard("{ArrowUp}");
  await expect.poll(() => highlighted()?.textContent).toBe("Command 199");
  await expect
    .poll(
      () =>
        highlighted()!.getBoundingClientRect().bottom <=
        document.querySelector('[role="listbox"]')!.getBoundingClientRect().bottom,
    )
    .toBe(true);
});

test("shows a group and a separator that sit inside a group", async () => {
  dispose = render(
    () => (
      <CommandPalette
        items={[
          {
            type: "group",
            label: "Issue",
            items: [
              "Assign",
              { type: "separator" },
              "Close",
              { type: "group", label: "Status", items: ["Done"] },
            ],
          },
        ]}
        defaultOpen
      />
    ),
    document.body,
  );
  flush();
  await expect.poll(visible).toEqual(["Assign", "Close", "Done"]);
  const headings = [...document.querySelectorAll(".culmen-command-palette__group-label")];
  expect(headings.map((heading) => heading.textContent)).toEqual(["Issue", "Status"]);
  expect(document.querySelectorAll(".culmen-command-palette__separator")).toHaveLength(1);
  document.querySelector<HTMLElement>('[role="combobox"]')!.focus();
  await userEvent.keyboard("done");
  await expect.poll(visible).toEqual(["Done"]);
});

test("reports a command's own value when two groups list it", async () => {
  const onAction = vi.fn();
  dispose = render(
    () => (
      <CommandPalette
        items={[
          { type: "group", label: "Recent", items: [{ value: "open", label: "Open file" }] },
          { type: "group", label: "All", items: [{ value: "open", label: "Open file" }] },
        ]}
        defaultOpen
        onAction={onAction}
      />
    ),
    document.body,
  );
  flush();
  await expect.poll(visible).toEqual(["Open file", "Open file"]);
  document.querySelector<HTMLElement>('[role="combobox"]')!.focus();
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(() => document.querySelectorAll("[data-highlighted]").length).toBe(1);
  await userEvent.click(document.querySelectorAll('[role="option"]')[1]!);
  await expect.poll(() => onAction.mock.calls).toEqual([["open"]]);
});

const status = () => document.querySelector(".culmen-command-palette__status")!.textContent;

test("adds a server's results after its own commands, and drops a slow old answer", async () => {
  const answers = new Map<string, (labels: string[]) => void>();
  const search = vi.fn(
    (query: string) =>
      new Promise<string[]>((resolve, reject) => {
        answers.set(query, (labels) => {
          if (labels.length > 0) resolve(labels);
          else reject(new Error("offline"));
        });
      }),
  );
  const onAction = vi.fn();
  dispose = render(
    () => (
      <CommandPalette
        items={["Open project", "Log out"]}
        search={search}
        onAction={onAction}
        defaultOpen
      />
    ),
    document.body,
  );
  flush();
  const input = document.querySelector<HTMLElement>('[role="combobox"]')!;
  input.focus();
  expect(search).not.toHaveBeenCalled();
  await userEvent.keyboard("pro");
  await expect.poll(() => answers.has("pro")).toBe(true);
  expect(visible()).toEqual(["Open project"]);
  await expect.poll(status).toBe("Searching");
  await userEvent.keyboard("j");
  await expect.poll(() => answers.has("proj")).toBe(true);
  answers.get("proj")!(["Zeus", "Apollo"]);
  await expect.poll(visible).toEqual(["Open project", "Zeus", "Apollo"]);
  expect(document.querySelector("mark")!.textContent).toBe("proj");
  answers.get("pro")!(["Old"]);
  await userEvent.keyboard("{ArrowDown}{ArrowDown}");
  expect(visible()).toEqual(["Open project", "Zeus", "Apollo"]);
  await userEvent.keyboard("e");
  expect(answers.has("proje")).toBe(false);
  expect([status(), ...visible()]).toEqual(["Searching", "Open project"]);
  await expect.poll(() => answers.has("proje")).toBe(true);
  answers.get("proje")!([]);
  await expect.poll(status).toContain("failed");
  expect(visible()).toEqual(["Open project"]);
});

const type = async (text: string) => {
  const input = document.querySelector<HTMLInputElement>('[role="combobox"]')!;
  input.focus();
  await userEvent.fill(input, text);
};

test("forgets the last search when it closes, and hides old results that do not match", async () => {
  const search = vi.fn((query: string) =>
    query === "zeus" ? new Promise<string[]>(() => {}) : Promise.resolve(["Apollo"]),
  );
  const [open, setOpen] = createSignal(true);
  dispose = render(
    () => (
      <CommandPalette items={["Log out"]} search={search} open={open()} onOpenChange={setOpen} />
    ),
    document.body,
  );
  flush();
  await type("moon");
  await expect.poll(visible).toEqual(["Apollo"]);
  await type("zeus");
  expect(visible()).toEqual([]);
  await type("moon");
  await expect.poll(visible).toEqual(["Apollo"]);
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => document.querySelector('[role="combobox"]')).toBe(null);
  const calls = search.mock.calls.length;
  setOpen(true);
  flush();
  await expect.poll(visible).toEqual(["Log out"]);
  expect(search).toHaveBeenCalledTimes(calls);
});

const marks = () => [...document.querySelectorAll("mark")].map((mark) => mark.textContent);

test("searches the server only from the first page", async () => {
  const search = vi.fn(() => Promise.resolve(["Apollo"]));
  dispose = render(
    () => (
      <CommandPalette
        items={[{ value: "theme", label: "Change theme", items: ["Dark", "Light"] }]}
        search={search}
        defaultOpen
      />
    ),
    document.body,
  );
  flush();
  document.querySelector<HTMLElement>('[role="combobox"]')!.focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(visible).toEqual(["Dark", "Light"]);
  await userEvent.keyboard("ig");
  await expect.poll(visible).toEqual(["Light"]);
  expect(marks()).toEqual(["ig"]);
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(search).not.toHaveBeenCalled();
});
