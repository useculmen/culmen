import { changedBy, defineSpec, type ChangeDetails, type ComponentSpec } from "@culmen/core";
import type { A2uiSurface as A2uiSurfaceModel, A2uiValue } from "@culmen/core/adapters/a2ui";
import { createA2uiCatalog, culmenCatalogId } from "@culmen/core/adapters/a2ui-catalog";
import type { A2uiComponent } from "@culmen/core/adapters/a2ui-messages";
import { a2uiSlots } from "@culmen/core/adapters/a2ui-props";
import { writeA2uiData } from "@culmen/core/adapters/a2ui";
import cardSpec from "@culmen/core/specs/card";
import { render, type JSX } from "@solidjs/web";
import { createContext, createSignal, flush, useContext, type Component } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { A2uiSurface, type A2uiCatalog, type A2uiRenderer } from "../a2ui-surface/a2ui-surface.tsx";
import { loadA2uiRenderer } from "../a2ui-surface/load-renderer.tsx";
import { createA2uiRenderer, culmenCatalog } from "./a2ui-catalog.tsx";
import { culmenComponents } from "./components.ts";

const specs = Object.values(
  import.meta.glob<ComponentSpec>("../../../core/src/specs/*.ts", {
    eager: true,
    import: "default",
  }),
);
const listed = Object.keys(createA2uiCatalog(specs).components);

let dispose: (() => void) | undefined;
afterEach(() => {
  dispose?.();
  document.body.replaceChildren();
});

const mount = (
  components: A2uiComponent[],
  start: A2uiValue,
  { refuse = false, catalog = culmenCatalog }: { refuse?: boolean; catalog?: A2uiCatalog } = {},
) => {
  const container = document.body.appendChild(document.createElement("div"));
  const [data, setData] = createSignal<A2uiValue>(start);
  const onDataChange = vi.fn((path: string, value: A2uiValue, details: ChangeDetails) => {
    if (refuse) details.cancel();
    else setData((before) => writeA2uiData(before, path, value));
  });
  const onMessage = vi.fn();
  const catalogs = { [culmenCatalogId]: catalog };
  const surface = (): A2uiSurfaceModel => ({
    id: "s",
    catalogId: culmenCatalogId,
    sendDataModel: false,
    data: data(),
    components: Object.fromEntries(components.map((component) => [component.id, component])),
  });
  dispose = render(
    () => (
      <A2uiSurface
        surface={surface()}
        catalogs={catalogs}
        onDataChange={onDataChange}
        onMessage={onMessage}
      />
    ),
    container,
  );
  flush();
  return { container, onDataChange, onMessage, setData };
};

test("draws every component that the catalog lists, with the children its spec names", () => {
  expect(Object.keys(culmenComponents).toSorted()).toEqual(listed.toSorted());
  const slots = Object.fromEntries(specs.map((spec) => [spec.name, a2uiSlots(spec)]));
  for (const [name, entry] of Object.entries(culmenComponents))
    expect([name, entry.slots ?? []]).toEqual([name, slots[name]]);
});

const field = { label: "Seat", value: { "@path": "/value" } };
const choices = { ...field, items: [{ value: "a", label: "Window" }] };
const content = { children: "Seat" };
const group = { children: ["seat"] };
const columns = [
  { key: "seat", header: "Seat" },
  { key: "free", header: "Free" },
];
const rows = [{ seat: "12A", free: true }, { seat: "4C" }];
const pictures = ["Avatar", "AvatarGroup", "QrCode", "Sparkline"];
const samples: Readonly<Record<string, Record<string, unknown>>> = {
  Button: content,
  IconButton: { icon: "close", "@accessibility": { label: "Seat" } },
  Toggle: content,
  ToggleGroup: { ...group, "@accessibility": { label: "Seats" } },
  Checkbox: content,
  Switch: content,
  Autocomplete: choices,
  Combobox: choices,
  Listbox: choices,
  NativeSelect: choices,
  InlineEdit: field,
  RadioGroup: choices,
  CheckboxGroup: { ...choices, value: { "@path": "/values" } },
  SegmentedControl: choices,
  Rating: { ...field, value: { "@path": "/count" } },
  TagsInput: { ...field, value: { "@path": "/values" } },
  ColorPicker: field,
  Select: choices,
  Markdown: content,
  Text: content,
  Badge: content,
  Heading: { ...content, level: 3 },
  Link: { ...content, href: "https://a.example/" },
  Stack: group,
  Grid: group,
  Card: { title: "Seat", footer: "seat" },
  Alert: { title: "Seat" },
  Avatar: { name: "Seat" },
  AvatarGroup: { "aria-label": "Trip", people: [{ name: "Seat" }] },
  LinkPreview: { href: "https://example.com/guide", title: "Seat" },
  AudioClip: {
    "aria-label": "Trip",
    src: "https://example.com/seat.mp3",
    duration: 4,
    transcript: "Seat",
  },
  Message: { author: "Seat" },
  Conversation: { "aria-label": "Trip", children: ["seat"] },
  Attachments: { attachments: [{ id: "a", name: "Seat", size: 1, type: "image/png" }] },
  TypingIndicator: { names: ["Seat"] },
  MediaViewer: {
    "aria-label": "Trip",
    items: [{ id: "a", src: "https://example.com/seat.webp", alt: "Seat" }],
  },
  FlowWalkthrough: { "aria-label": "Trip", steps: [{ id: "a", title: "Seat" }] },
  Highlight: { text: "Seat 12A", query: "seat" },
  Timeline: { events: [{ id: "a", title: "Seat", time: "2026-10-14T09:00:00Z" }] },
  Accordion: { items: [{ value: "a", label: "Seat", content: ["seat"] }] },
  DescriptionList: { items: [{ term: "Seat", details: "12A" }] },
  Empty: { title: "None", media: "seat" },
  Item: { title: "Row 12", actions: ["seat"] },
  Meter: { label: "Seat", value: 3, max: 9 },
  Progress: { label: "Seat" },
  Stepper: { steps: [{ label: "Seat" }], current: 0 },
  Stat: { label: "Seat", value: "12A" },
  QrCode: { label: "Seat", value: "https://example.com/seat" },
  Sparkline: { label: "Seat", values: [1, 3, 2] },
  Chart: {
    "@accessibility": { label: "Seats" },
    data: [{ month: "May", seats: 3 }, { month: "June" }],
    x: "month",
    series: [{ key: "seats", label: "Seat" }],
  },
  Table: { caption: "Seats", columns, rows },
  Funnel: { "@accessibility": { label: "Seats" }, steps: [{ label: "Seat", value: 3 }] },
  Heatmap: {
    caption: "Seats",
    data: [{ row: "Seat", deck: "Upper", taken: 3 }],
    x: "deck",
    y: "row",
    value: "taken",
  },
  DataTable: { caption: "Seats", columns, data: rows },
  Tabs: { label: "Seats", items: [{ value: "a", label: "Seat", content: ["seat"] }] },
  RequestInbox: { items: [{ id: "a", kind: "question", title: "Seat" }] },
  RunTimeline: {
    items: [
      {
        id: "a",
        title: "Seat",
        status: "done",
        start: 0,
        spans: [{ status: "running", start: 0, end: 1000 }],
      },
    ],
  },
  RunTree: {
    items: [
      {
        id: "a",
        title: "Trip",
        status: "waiting",
        children: [
          {
            id: "b",
            title: "Flight",
            status: "running",
            children: [{ id: "c", title: "Seat", status: "done" }],
          },
        ],
      },
    ],
  },
  UsageBudget: { label: "Seat", used: 2, limit: 5 },
  DiffView: { patch: "@@ -1 +1 @@\n-Sofa\n+Seat" },
  CodeBlock: { code: "Seat" },
  TerminalOutput: { output: "Seat" },
  ArtifactPanel: {
    items: [{ id: "a", title: "Trip", kind: "document", versions: [{ version: 1 }] }],
    children: "seat",
  },
};

test.each(listed)("draws %s from an agent's description", async (name) => {
  const { container } = mount(
    [
      { id: "root", component: name, ...(samples[name] ?? field) },
      { id: "seat", component: "Text", children: "Seat" },
    ],
    {},
  );
  await expect.poll(() => container.querySelector(".culmen-a2ui-surface__pending")).toBeNull();
  if (name === "Separator") expect(container.querySelector("[role=separator]")).not.toBeNull();
  else if (name === "IconButton")
    expect(container.querySelector("button")!.getAttribute("aria-label")).toBe("Seat");
  else if (pictures.includes(name))
    expect(container.querySelector("[role=img]")!.getAttribute("aria-label")).toBe("Seat");
  else expect(container.textContent).toContain("Seat");
});

const bind = (value: unknown, path: string, data: Record<string, A2uiValue>): unknown => {
  if (typeof value === "object" && !Array.isArray(value)) return value;
  data[path] = value as A2uiValue;
  return { "@path": `/${path}` };
};

test.each(listed)("draws %s when its data arrives late", async (name) => {
  const { slots = [] }: { slots?: readonly string[] } = culmenComponents[name]!;
  const data: Record<string, A2uiValue> = { value: name === "NumberField" ? 1 : "a" };
  const bound = Object.fromEntries(
    Object.entries(samples[name] ?? field).map(([prop, value]) => [
      prop,
      slots.some((slot) => slot.startsWith(prop)) ? value : bind(value, prop, data),
    ]),
  );
  const { container, setData } = mount(
    [
      { id: "root", component: "Stack", children: ["subject", "after"] },
      { id: "subject", component: name, ...bound },
      { id: "seat", component: "Text", children: "Seat" },
      { id: "after", component: "Text", children: { "@path": "/after" } },
    ],
    {},
  );
  await expect.poll(() => container.querySelector(".culmen-a2ui-surface__pending")).toBeNull();
  setData({ ...data, after: "Arrived" });
  flush();
  await expect.poll(() => container.textContent).toContain("Arrived");
  if (pictures.includes(name))
    expect(container.querySelector("[role=img]")!.getAttribute("aria-label")).toBe("Seat");
  else if (name === "IconButton")
    expect(container.querySelector("button")!.getAttribute("aria-label")).toBe("Seat");
  else if (name !== "Separator") expect(container.textContent).toContain("Seat");
});

test("keeps a child up to date after the parent around it has changed", async () => {
  const { container, setData } = mount(
    [
      { id: "root", component: "Card", title: { "@path": "/title" }, children: ["seat"] },
      { id: "seat", component: "Text", children: { "@path": "/seat" } },
    ],
    { title: "Flight", seat: "12A" },
  );
  await expect.poll(() => container.textContent).toBe("Flight12A");
  const seat = container.querySelector(".culmen-text");
  setData({ title: "Train", seat: "12A" });
  flush();
  setData({ title: "Train", seat: "4C" });
  flush();
  expect(container.textContent).toBe("Train4C");
  expect(container.querySelector(".culmen-text")).toBe(seat);
});

const Choice = createContext<() => unknown>(() => "none");
const Group = (props: Record<string, unknown>) => {
  const choice = () => props["choice"];
  return <Choice value={choice}>{props["children"] as JSX.Element}</Choice>;
};
const Member = () => {
  const choice = useContext(Choice);
  return <span>{choice() as string}</span>;
};

test("keeps the components inside a list item while the list changes", async () => {
  const { container, setData } = mount(
    [
      {
        id: "root",
        component: "Tabs",
        label: "Trip",
        items: [{ value: "a", label: { "@path": "/name" }, content: ["seat"] }],
      },
      { id: "seat", component: "TextField", label: "Seat", value: { "@path": "/seat" } },
    ],
    { name: "Out", seat: "12A" },
  );
  await expect.poll(() => container.querySelector("input")).not.toBeNull();
  const input = container.querySelector("input")!;
  input.focus();
  setData({ name: "Back", seat: "4C" });
  flush();
  expect(container.querySelector("[role=tab]")!.textContent).toBe("Back");
  expect(container.querySelector("input")).toBe(input);
  expect(document.activeElement).toBe(input);
  expect(input.value).toBe("4C");
});

test("gives a child the context that its parent provides", () => {
  const catalog = {
    ...culmenCatalog,
    slots: { Group: ["children"] },
    components: {
      Group: createA2uiRenderer(
        defineSpec({
          ...cardSpec,
          name: "Group",
          data: {
            children: { type: "components", holds: "The members" },
            choice: { type: "string", holds: "The chosen one" },
          },
        }),
        Group,
      ),
      Member,
    },
  } satisfies A2uiCatalog;
  const { container, setData } = mount(
    [
      { id: "root", component: "Group", choice: { "@path": "/choice" }, children: ["a"] },
      { id: "a", component: "Member" },
    ],
    { choice: "x" },
    { catalog },
  );
  const member = container.querySelector("span");
  expect(container.textContent).toBe("x");
  setData({ choice: "y" });
  flush();
  expect(container.textContent).toBe("y");
  expect(container.querySelector("span")).toBe(member);
});

test("lets a person pick between the toggles of a group", async () => {
  const { container, onDataChange, setData } = mount(
    [
      {
        id: "root",
        component: "ToggleGroup",
        "@accessibility": { label: "Seat" },
        children: ["window", "aisle"],
        value: { "@path": "/seat" },
      },
      { id: "window", component: "Toggle", children: "Window", value: "w" },
      { id: "aisle", component: "Toggle", children: "Aisle", value: "a" },
    ],
    { seat: ["w"] },
  );
  await expect.poll(() => container.querySelectorAll("button").length).toBe(2);
  const pressed = () =>
    [...container.querySelectorAll("button")].map((button) => button.ariaPressed);
  expect(container.querySelector("[role=group]")!.getAttribute("aria-label")).toBe("Seat");
  await expect.poll(pressed).toEqual(["true", "false"]);
  await userEvent.click(container.querySelectorAll("button")[1]!);
  expect(onDataChange.mock.lastCall!.slice(0, 2)).toEqual(["/seat", ["a"]]);
  expect(pressed()).toEqual(["false", "true"]);
  await userEvent.keyboard("{ArrowLeft}");
  expect(document.activeElement!.textContent).toBe("Window");
  setData({ seat: ["w"] });
  flush();
  expect(pressed()).toEqual(["true", "false"]);
});

test("leaves out a component that fails, keeps the rest working and draws it once it can", async () => {
  const report = vi.spyOn(globalThis, "reportError").mockImplementation(() => {});
  const { container, setData } = mount(
    [
      { id: "root", component: "Stack", children: ["events", "seat"] },
      {
        id: "events",
        component: "Timeline",
        timeZone: { "@path": "/zone" },
        events: [{ id: "a", title: "Boarding", time: "2026-10-14" }],
      },
      { id: "seat", component: "Text", children: { "@path": "/seat" } },
    ],
    { zone: "Mars", seat: "12A" },
  );
  await expect.poll(() => container.textContent).toBe("12A");
  expect(report).toHaveBeenCalledExactlyOnceWith(expect.any(RangeError));
  setData({ zone: "Mars", seat: "4C" });
  flush();
  expect(container.textContent).toBe("4C");
  setData({ zone: "Europe/Berlin", seat: "4C" });
  flush();
  expect(container.textContent).toContain("Boarding");
  report.mockRestore();
});

const many = (count: number) =>
  Array.from({ length: count }, (_, at) => ({ seat: `Seat ${at + 1}`, free: at % 2 === 0 }));

test("pages through 100,000 rows from an agent", async () => {
  const { container, setData } = mount(
    [{ id: "root", component: "DataTable", caption: "Seats", columns, data: { "@path": "/rows" } }],
    { rows: many(1) },
  );
  await expect.poll(() => container.textContent).toContain("Seat 1");
  setData({ rows: many(100_000) });
  flush();
  expect(container.textContent).toContain("Seat 2");
  expect(container.querySelectorAll("tbody tr").length).toBeLessThan(100);
});

test.each([
  ["Table", { caption: "Seats", columns }, "rows"],
  ["Chart", samples["Chart"]!, "data"],
])("leaves out a %s with more rows than it can draw, until they fit", async (name, props, list) => {
  const report = vi.spyOn(globalThis, "reportError").mockImplementation(() => {});
  const { container, setData } = mount(
    [
      { id: "root", component: "Stack", children: ["big", "seat"] },
      { id: "big", component: name, ...props, [list]: { "@path": "/rows" } },
      { id: "seat", component: "Text", children: "12A" },
    ],
    { rows: many(1001) },
  );
  await expect.poll(() => container.textContent).toBe("12A");
  expect(report).toHaveBeenCalledExactlyOnceWith(
    new RangeError(`${list} takes a list of rows, 1000 at most, not 1001.`),
  );
  for (const [count, tables] of [
    [3, 1],
    [1001, 0],
    [4, 1],
  ] as const) {
    setData({ rows: many(count) });
    flush();
    expect(container.querySelectorAll("table")).toHaveLength(tables);
    expect(container.textContent).toContain("12A");
  }
  report.mockRestore();
});

const draw = (Drawn: Component) => {
  const container = document.body.appendChild(document.createElement("div"));
  const stop = render(() => <Drawn />, container);
  flush();
  return { container, stop };
};

test("says that a component could not be loaded, and tries again on the next surface", async () => {
  const report = vi.spyOn(globalThis, "reportError").mockImplementation(() => {});
  const lost = new Error("offline");
  const load = vi.fn(async (): Promise<A2uiRenderer> => () => "Seat");
  load.mockRejectedValueOnce(lost);
  const Seat = loadA2uiRenderer(load) as Component;
  const first = draw(Seat);
  await expect.poll(() => first.container.textContent).toBe("This part did not load");
  expect(report).toHaveBeenCalledExactlyOnceWith(lost);
  first.stop();
  const second = draw(Seat);
  await expect.poll(() => second.container.textContent).toBe("Seat");
  second.stop();
  report.mockRestore();
});

test("tells the agent which button a person pressed, once its checks pass", async () => {
  const { container, onMessage, setData } = mount(
    [
      {
        id: "root",
        component: "Button",
        children: "Book",
        startIcon: "check",
        action: { event: { name: "book", context: { seat: { "@path": "/seat" } } } },
        "@checks": [
          {
            condition: { "@call": "required", args: { value: { "@path": "/seat" } } },
            message: "Choose a seat",
          },
        ],
      },
    ],
    {},
  );
  await expect.poll(() => container.querySelector("button")).not.toBeNull();
  const button = container.querySelector("button")!;
  expect(button.disabled).toBe(true);
  setData({ seat: "12A" });
  flush();
  await userEvent.click(button);
  expect(onMessage).toHaveBeenCalledOnce();
  const [message, details] = onMessage.mock.lastCall!;
  expect(message).toMatchObject({
    version: "1.0",
    action: { name: "book", sourceComponentId: "root", context: { seat: "12A" } },
  });
  expect(changedBy(details)).toBe("person");
});

const site = {
  id: "root",
  component: "InputGroup",
  label: "Site",
  end: "check",
  value: { "@path": "/site" },
  "@checks": [
    {
      condition: { "@call": "required", args: { value: { "@path": "/site" } } },
      message: "Add it",
    },
  ],
};
const check = { id: "check", component: "Checkbox", children: "Public", checked: true };

test("writes an edit to the data, keeps focus and shows what a check says", async () => {
  const { container, onDataChange } = mount([site, check], { site: "a" });
  await expect.poll(() => container.querySelectorAll("input").length).toBe(2);
  const input = container.querySelector<HTMLInputElement>("input:not([type=checkbox])")!;
  await userEvent.type(input, "bc");
  expect(container.querySelector("input:not([type=checkbox])")).toBe(input);
  expect(document.activeElement).toBe(input);
  expect(input.value).toBe("abc");
  expect(onDataChange.mock.lastCall!.slice(0, 2)).toEqual(["/site", "abc"]);
  expect(changedBy(onDataChange.mock.lastCall![2])).toBe("person");
  await userEvent.clear(input);
  await expect.poll(() => container.textContent).toContain("Add it");
  const box = container.querySelector<HTMLInputElement>("input[type=checkbox]")!;
  await userEvent.click(box);
  expect(box.checked).toBe(false);
});

test("puts back an edit that the app refuses", async () => {
  const { container } = mount([site, check], { site: "a" }, { refuse: true });
  await expect.poll(() => container.querySelectorAll("input").length).toBe(2);
  const input = container.querySelector<HTMLInputElement>("input:not([type=checkbox])")!;
  await userEvent.type(input, "b");
  expect(input.value).toBe("a");
});

test("opens only safe addresses, and keeps a picture out until the app allows it", async () => {
  const { container } = mount(
    [
      { id: "root", component: "Stack", children: ["bad", "good", "face"] },
      { id: "bad", component: "Link", children: "Bad", href: " JAVA\tscript:alert(1)" },
      { id: "good", component: "Link", children: "Good", href: "/orders" },
      { id: "face", component: "Avatar", name: "Ada King", src: "https://tracker.example/p.png" },
    ],
    {},
  );
  await expect.poll(() => container.textContent).toBe("BadGoodAK");
  expect([...container.querySelectorAll("a")].map((link) => link.getAttribute("href"))).toEqual([
    null,
    "/orders",
  ]);
  expect(container.querySelector("img")).toBeNull();
});
