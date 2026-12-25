import "@culmen/css/command-palette.css";
import { commandPaletteItems, describeCommandPalette } from "@culmen/conformance/command-palette";
import type { ToolCall } from "@culmen/core";
import { createOperator, defineAction, type ToolResult } from "@culmen/core/engines/bridge";
import { useRef, useState } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { CommandPalette } from "./command-palette.tsx";

describeCommandPalette(({ class: className, ...props }, container) =>
  mount(<CommandPalette {...props} className={className} items={commandPaletteItems} />, container),
);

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
  dispose = mount(<CommandPalette items={commandPaletteItems} defaultOpen />, document.body);
  await expect.poll(palette).not.toBeNull();
  const { left, right } = palette()!.getBoundingClientRect();
  expect(left).toBeGreaterThan(0);
  expect(left).toBeCloseTo(document.documentElement.clientWidth - right, 0);
});

test("filters the list from defaultQuery when it opens", async () => {
  dispose = mount(
    <CommandPalette items={commandPaletteItems} defaultOpen defaultQuery="settings" />,
    document.body,
  );
  await expect.poll(visible).toEqual(["Open settings"]);
});

test("reports typing through onQueryChange and follows a controlled query", async () => {
  const onQueryChange = vi.fn();
  const typed = mountWith(
    "",
    (query) => (
      <CommandPalette
        items={commandPaletteItems}
        defaultOpen
        query={query}
        onQueryChange={onQueryChange}
      />
    ),
    document.body,
  );
  dispose = typed.dispose;
  await expect.poll(() => document.querySelector('[role="combobox"]')).not.toBeNull();
  await userEvent.type(document.querySelector<HTMLElement>('[role="combobox"]')!, "s");
  await expect.poll(() => onQueryChange.mock.calls[0]?.[0]).toBe("s");
  expect(visible()).toContain("Go home");
  typed.set("settings");
  await expect.poll(visible).toEqual(["Open settings"]);
});

const labelStart = (option: Element) => {
  const range = document.createRange();
  range.selectNodeContents([...option.childNodes].findLast((node) => node.textContent !== "")!);
  return range.getBoundingClientRect().left;
};

test("draws a search icon and lines up commands with and without an icon", async () => {
  dispose = mount(
    <CommandPalette
      items={[
        { value: "home", label: "Go home", icon: "home" },
        { value: "settings", label: "Open settings" },
      ]}
      defaultOpen
    />,
    document.body,
  );
  await expect.poll(() => document.querySelectorAll('[role="option"]').length).toBe(2);
  const icon = document.querySelector(".culmen-command-palette__search .culmen-icon")!;
  expect(icon).toHaveAttribute("aria-hidden", "true");
  const [home, settings] = [...document.querySelectorAll('[role="option"]')];
  await expect.poll(() => labelStart(settings!) - labelStart(home!)).toBeCloseTo(0, 0);
});

test("a refused query leaves the typed text and the list as they were", async () => {
  dispose = mount(
    <CommandPalette
      items={commandPaletteItems}
      defaultOpen
      defaultQuery="set"
      onQueryChange={(query, details) => query.includes("z") && details.cancel()}
    />,
    document.body,
  );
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
  dispose = mount(<CommandPalette items={items} defaultOpen />, document.body);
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
  dispose = mount(<CommandPalette items={items} defaultOpen />, document.body);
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
  dispose = mount(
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
    />,
    document.body,
  );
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
  dispose = mount(
    <CommandPalette
      items={[
        { type: "group", label: "Recent", items: [{ value: "open", label: "Open file" }] },
        { type: "group", label: "All", items: [{ value: "open", label: "Open file" }] },
      ]}
      defaultOpen
      onAction={onAction}
    />,
    document.body,
  );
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
  dispose = mount(
    <CommandPalette
      items={["Open project", "Log out"]}
      search={search}
      onAction={onAction}
      defaultOpen
    />,
    document.body,
  );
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
  const shown = mountWith(
    true,
    (open) => (
      <CommandPalette
        items={["Log out"]}
        search={search}
        open={open}
        onOpenChange={(next) => queueMicrotask(() => shown.set(next))}
      />
    ),
    document.body,
  );
  dispose = shown.dispose;
  await type("moon");
  await expect.poll(visible).toEqual(["Apollo"]);
  await type("zeus");
  expect(visible()).toEqual([]);
  await type("moon");
  await expect.poll(visible).toEqual(["Apollo"]);
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => document.querySelector('[role="combobox"]')).toBe(null);
  const calls = search.mock.calls.length;
  shown.set(true);
  await expect.poll(visible).toEqual(["Log out"]);
  expect(search).toHaveBeenCalledTimes(calls);
});

const marks = () => [...document.querySelectorAll("mark")].map((mark) => mark.textContent);

test("searches the server only from the first page", async () => {
  const search = vi.fn(() => Promise.resolve(["Apollo"]));
  dispose = mount(
    <CommandPalette
      items={[{ value: "theme", label: "Change theme", items: ["Dark", "Light"] }]}
      search={search}
      defaultOpen
    />,
    document.body,
  );
  document.querySelector<HTMLElement>('[role="combobox"]')!.focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(visible).toEqual(["Dark", "Light"]);
  await userEvent.keyboard("ig");
  await expect.poll(visible).toEqual(["Light"]);
  expect(marks()).toEqual(["ig"]);
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(search).not.toHaveBeenCalled();
});

const askFor = (choose: () => Promise<readonly ToolCall[]>) => {
  let title = "Apollo";
  const setTitle = (next: string) => {
    title = next;
  };
  const asked = vi.fn();
  const send = vi.fn();
  const operator = createOperator({
    allow: ({ confirm }) => {
      if (confirm !== undefined) asked(confirm, palette());
      return confirm === undefined;
    },
  });
  const state = { key: "title", label: "Title", read: () => title, write: setTitle };
  operator.offer({
    rename: defineAction(
      {
        summary: "Rename it",
        inputs: { title: { type: "string", required: true, holds: "The new title" } },
        effect: "change",
      },
      (inputs, { change }) => change(state, inputs.title),
    ),
    send: defineAction({ summary: "Send it", inputs: {}, effect: "consequential" }, send),
    look: defineAction({ summary: "Look", inputs: {}, effect: "read" }, () => "Apollo"),
  });
  const model = {
    tools: () => operator.agent({ id: "assistant" }).tools(),
    choose: vi.fn(choose),
    onResults: vi.fn<(results: readonly ToolResult[]) => void>(),
  };
  const unmount = mount(
    <CommandPalette items={commandPaletteItems} defaultOpen model={model} />,
    document.body,
  );
  dispose = () => {
    unmount();
    operator.destroy();
  };
  return { operator, title: () => title, asked, send, model };
};

const rows = () =>
  [...document.querySelectorAll('[role="option"]:not([hidden])')].map((row) => row.textContent);

const search = () => document.querySelector<HTMLInputElement>('[role="combobox"]')!;

const enter = { key: "Enter", bubbles: true, cancelable: true };

const readAnswer = () => new Promise((resolve) => setTimeout(resolve, 600));

const askRow = () => document.querySelector<HTMLElement>('[role="option"]:not([hidden])')!;

test("turns words into an action that runs only once the person chooses it", async () => {
  const { operator, title, model } = askFor(() =>
    Promise.resolve([{ name: "rename", input: { title: "Atlas" } }]),
  );
  await userEvent.type(search(), "call it atlas");
  await expect.poll(rows).toEqual(["Ask for: call it atlas"]);
  await userEvent.keyboard("{Enter}");
  await expect.poll(rows).toEqual(["Rename it: “Atlas”"]);
  expect(status()).toBe("Rename it: “Atlas”. Choose it to go ahead.");
  expect(model.choose.mock.calls[0]).toMatchObject([
    "call it atlas",
    { tools: [{ name: "rename" }, { name: "send" }] },
  ]);
  expect(title()).toBe("Apollo");
  await readAnswer();
  await userEvent.keyboard("{Enter}");
  await expect.poll(title).toBe("Atlas");
  await expect.poll(palette).toBeNull();
  await expect.poll(() => model.onResults.mock.calls).toMatchObject([[[{ ok: true }]]]);
  await operator.changes.undo(operator.changes.changes().map(({ id }) => id));
  expect(title()).toBe("Apollo");
});

test("runs the chosen action when the app does not ask for results", async () => {
  const { title, model } = askFor(() =>
    Promise.resolve([{ name: "rename", input: { title: "Atlas" } }]),
  );
  Reflect.deleteProperty(model, "onResults");
  await userEvent.type(search(), "call it atlas{Enter}");
  await expect.poll(rows).toEqual(["Rename it: “Atlas”"]);
  await readAnswer();
  await userEvent.keyboard("{Enter}");
  await expect.poll(title).toBe("Atlas");
});

test("keeps the app's commands before the words", async () => {
  askFor(() => Promise.resolve([]));
  await userEvent.type(search(), "settings");
  await expect.poll(rows).toEqual(["Open settings", "Ask for: settings"]);
});

test("does not run on the press that asked", async () => {
  const { title } = askFor(() => Promise.resolve([{ name: "rename", input: { title: "Atlas" } }]));
  await userEvent.type(search(), "call it atlas");
  await expect.poll(rows).toEqual(["Ask for: call it atlas"]);
  await userEvent.dblClick(askRow());
  await expect.poll(rows).toEqual(["Rename it: “Atlas”"]);
  await readAnswer();
  search().dispatchEvent(new KeyboardEvent("keydown", { ...enter, repeat: true }));
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect([title(), rows()]).toEqual(["Apollo", ["Rename it: “Atlas”"]]);
  search().dispatchEvent(new KeyboardEvent("keydown", enter));
  await expect.poll(title).toBe("Atlas");
});

test.each([
  ["key", () => search().dispatchEvent(new KeyboardEvent("keydown", enter))],
  ["click", () => askRow().click()],
])("ignores a %s that lands just as the answer shows", async (_, press) => {
  const slow = Promise.withResolvers<readonly ToolCall[]>();
  const { title } = askFor(() => slow.promise);
  await userEvent.type(search(), "call it atlas{Enter}");
  await expect.poll(status).toBe("Finding the right action");
  const shown = new Promise<void>((resolve) => {
    const observer = new MutationObserver(() => {
      if (rows()[0] !== "Rename it: “Atlas”") return;
      observer.disconnect();
      press();
      resolve();
    });
    observer.observe(document.body, { childList: true, characterData: true, subtree: true });
  });
  slow.resolve([{ name: "rename", input: { title: "Atlas" } }]);
  await shown;
  await readAnswer();
  expect([title(), rows()]).toEqual(["Apollo", ["Rename it: “Atlas”"]]);
  press();
  await expect.poll(title).toBe("Atlas");
});

test("leaves the other commands in place when the answer arrives", async () => {
  askFor(() => Promise.resolve([{ name: "send", input: {} }]));
  await userEvent.type(search(), "settings");
  await expect.poll(rows).toEqual(["Open settings", "Ask for: settings"]);
  await userEvent.keyboard("{ArrowDown}{Enter}");
  await expect.poll(rows).toEqual(["Open settings", "Send it"]);
});

test("closes before an action with consequences asks the person", async () => {
  const { asked, send, model } = askFor(() => Promise.resolve([{ name: "send", input: {} }]));
  await userEvent.type(search(), "send this off{Enter}");
  await expect.poll(rows).toEqual(["Send it"]);
  await readAnswer();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => model.onResults.mock.calls.length).toBe(1);
  expect(asked).toHaveBeenCalledExactlyOnceWith(expect.anything(), null);
  expect(send).not.toHaveBeenCalled();
});

test.each([
  ["an unknown action", [{ name: "erase", input: {} }]],
  ["an action that only reads", [{ name: "look", input: {} }]],
  ["inputs that do not fit", [{ name: "rename", input: { title: 4 } }]],
  [
    "one wrong action among others",
    [
      { name: "send", input: {} },
      { name: "rename", input: {} },
    ],
  ],
  ["nothing", []],
])("offers nothing when the model answers with %s", async (_, calls) => {
  const { model } = askFor(() => Promise.resolve(calls));
  await userEvent.type(search(), "do it all{Enter}");
  await expect.poll(status).toBe("No action fits these words. Try other words.");
  expect(rows()).toEqual(["Ask for: do it all"]);
  expect(model.onResults).not.toHaveBeenCalled();
});

test("drops the answer to words that have changed, and asks again after a failure", async () => {
  const slow = Promise.withResolvers<readonly ToolCall[]>();
  const { model } = askFor(() => slow.promise);
  await userEvent.type(search(), "call it atlas{Enter}");
  await expect.poll(status).toBe("Finding the right action");
  await userEvent.type(search(), "!");
  slow.resolve([{ name: "rename", input: { title: "Atlas" } }]);
  await expect.poll(rows).toEqual(["Ask for: call it atlas!"]);
  model.choose.mockRejectedValueOnce(new Error("Offline"));
  await userEvent.keyboard("{Enter}");
  await expect.poll(status).toMatch(/failed/);
  await userEvent.keyboard("{Enter}");
  await expect.poll(rows).toEqual(["Rename it: “Atlas”"]);
});

function Pages() {
  const [name, setName] = useState("Runs");
  const hasMoved = useRef(false);
  return (
    <>
      <button type="button">Search</button>
      <h1 key={name} tabIndex={-1}>
        {name}
      </h1>
      <CommandPalette
        items={["Requests"]}
        shortcut="Control+k"
        onAction={(value) => {
          hasMoved.current = true;
          setName(value);
        }}
        finalFocus={() => (hasMoved.current ? document.querySelector("h1") : undefined)}
      />
    </>
  );
}

test("puts focus on the page that an action opened, and back when nothing ran", async () => {
  dispose = mount(<Pages />, document.body);
  const opener = document.querySelector("button")!;
  opener.focus();
  await userEvent.keyboard("{Control>}k{/Control}");
  await expect.poll(palette).not.toBeNull();
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => document.activeElement).toBe(opener);
  await userEvent.keyboard("{Control>}k{/Control}");
  await expect.poll(palette).not.toBeNull();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => document.activeElement?.textContent).toBe("Requests");
});
