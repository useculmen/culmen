import {
  boundCulmenFixture,
  culmenFixture,
  culmenSamples,
  sampleColumns as columns,
} from "@culmen/conformance/a2ui-fixtures";
import { changedBy, defineSpec, type ChangeDetails, type ComponentSpec } from "@culmen/core";
import type { A2uiValue } from "@culmen/core/adapters/a2ui";
import { createA2uiCatalog, culmenCatalogId } from "@culmen/core/adapters/a2ui-catalog";
import type { A2uiComponent } from "@culmen/core/adapters/a2ui-messages";
import { a2uiSlots } from "@culmen/core/adapters/a2ui-props";
import { writeA2uiData } from "@culmen/core/adapters/a2ui";
import cardSpec from "@culmen/core/specs/card";
import { createContext, StrictMode, use, type ReactNode } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import {
  A2uiSurface,
  type A2uiCatalog,
  type A2uiRenderer,
  type A2uiRendererProps,
} from "../a2ui-surface/index.ts";
import { loadA2uiRenderer } from "../a2ui-surface/load-renderer.tsx";
import { mount as draw, mountWith } from "../story-support/mount.tsx";
import { culmenComponents } from "./components.ts";
import { createA2uiRenderer, culmenCatalog } from "./index.ts";

const specs = Object.values(
  import.meta.glob<ComponentSpec>("../../../core/src/specs/*.ts", {
    eager: true,
    import: "default",
  }),
);
const folders = new Set(
  Object.keys(import.meta.glob("../*/index.ts")).map((path) => path.split("/")[1]),
);
const folderOf = (name: string) => name.replaceAll(/(?<=[a-z])(?=[A-Z])/g, "-").toLowerCase();
const listed = Object.keys(createA2uiCatalog(specs).components).filter((name) =>
  folders.has(folderOf(name)),
);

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
  let latest = start;
  const onDataChange = vi.fn((path: string, value: A2uiValue, details: ChangeDetails) => {
    if (refuse) details.cancel();
    else setData(writeA2uiData(latest, path, value));
  });
  const onMessage = vi.fn();
  const { dispose: stop, set: show } = mountWith(
    start,
    (data) => (
      <StrictMode>
        <A2uiSurface
          surface={{
            id: "s",
            catalogId: culmenCatalogId,
            sendDataModel: false,
            data,
            components: Object.fromEntries(
              components.map((component) => [component.id, component]),
            ),
          }}
          catalogs={{ [culmenCatalogId]: catalog }}
          onDataChange={onDataChange}
          onMessage={onMessage}
        />
      </StrictMode>
    ),
    container,
  );
  dispose = stop;
  const setData = (data: A2uiValue) => {
    latest = data;
    show(data);
  };
  return { container, onDataChange, onMessage, setData };
};

test("draws every component that the catalog lists, with the children its spec names", () => {
  expect(Object.keys(culmenComponents).toSorted()).toEqual(listed.toSorted());
  const slots = Object.fromEntries(specs.map((spec) => [spec.name, a2uiSlots(spec)]));
  for (const [name, entry] of Object.entries(culmenComponents))
    expect([name, entry.slots ?? []]).toEqual([name, slots[name]]);
});

const textOf = (name: string) =>
  name === "AiLabel" ? "Written by AI" : name === "Time" ? "Oct 14, 2026" : "Seat";

const pictures = ["Avatar", "AvatarGroup", "QrCode", "Sparkline"];

test.each(listed)("draws %s from an agent's description", async (name) => {
  await culmenComponents[name]!.load();
  const { container } = mount(Object.values(culmenFixture(name).components), {});
  await expect.poll(() => container.querySelector(".culmen-a2ui-surface__pending")).toBeNull();
  if (name === "Separator") expect(container.querySelector("[role=separator]")).not.toBeNull();
  else if (name === "IconButton")
    expect(container.querySelector("button")!.getAttribute("aria-label")).toBe("Seat");
  else if (pictures.includes(name))
    expect(container.querySelector("[role=img]")!.getAttribute("aria-label")).toBe("Seat");
  else expect(container.textContent).toContain(textOf(name));
});

test.each(listed)("draws %s when its data arrives late", async (name) => {
  await culmenComponents[name]!.load();
  const { data, components } = boundCulmenFixture(name, culmenComponents[name]!.slots ?? []);
  const { container, setData } = mount(
    [
      { id: "root", component: "Stack", children: ["subject", "after"] },
      { ...components["root"]!, id: "subject" },
      components["seat"]!,
      { id: "after", component: "Text", children: { "@path": "/after" } },
    ],
    {},
  );
  await expect.poll(() => container.querySelector(".culmen-a2ui-surface__pending")).toBeNull();
  setData({ ...(data as object), after: "Arrived" });
  await expect.poll(() => container.textContent).toContain("Arrived");
  if (pictures.includes(name))
    expect(container.querySelector("[role=img]")!.getAttribute("aria-label")).toBe("Seat");
  else if (name === "IconButton")
    expect(container.querySelector("button")!.getAttribute("aria-label")).toBe("Seat");
  else if (name !== "Separator") expect(container.textContent).toContain(textOf(name));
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
  setData({ title: "Train", seat: "4C" });
  expect(container.textContent).toBe("Train4C");
  expect(container.querySelector(".culmen-text")).toBe(seat);
});

const Choice = createContext<unknown>("none");
const Group = (props: Record<string, unknown>) => (
  <Choice value={props["choice"]}>{props["children"] as ReactNode}</Choice>
);
const Member = () => <span>{use(Choice) as string}</span>;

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
  expect(pressed()).toEqual(["true", "false"]);
});

const Clock = ({ timeZone }: Record<string, unknown>) => (
  <time>{new Intl.DateTimeFormat("en", { timeZone: timeZone as string }).format(0)}</time>
);

const clock = createA2uiRenderer(
  defineSpec({
    ...cardSpec,
    name: "Clock",
    data: { timeZone: { type: "string", holds: "The time zone" } },
  }),
  Clock,
);

test("leaves out a component that fails, keeps the rest working and draws it once it can", async () => {
  const report = vi.spyOn(globalThis, "reportError").mockImplementation(() => {});
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const { container, setData } = mount(
    [
      { id: "root", component: "Stack", children: ["events", "seat"] },
      { id: "events", component: "Clock", timeZone: { "@path": "/zone" } },
      { id: "seat", component: "Text", children: { "@path": "/seat" } },
    ],
    { zone: "Mars", seat: "12A" },
    {
      catalog: {
        ...culmenCatalog,
        components: { ...culmenCatalog.components, Clock: clock },
      },
    },
  );
  await expect.poll(() => container.textContent).toBe("12A");
  expect(report).toHaveBeenCalledExactlyOnceWith(expect.any(RangeError));
  setData({ zone: "Mars", seat: "4C" });
  expect(container.textContent).toBe("4C");
  expect(report).toHaveBeenCalledOnce();
  setData({ zone: "Europe/Berlin", seat: "4C" });
  expect(container.textContent).toContain("1970");
  report.mockRestore();
  log.mockRestore();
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
  expect(container.textContent).toContain("Seat 2");
  expect(container.querySelectorAll("tbody tr").length).toBeLessThan(100);
});

const limited: [string, Record<string, unknown>, string][] = [
  ["Table", { caption: "Seats", columns }, "rows"],
  ["Chart", culmenSamples["Chart"]!, "data"],
];

test.each(limited.filter(([name]) => listed.includes(name)))(
  "leaves out a %s with more rows than it can draw, until they fit",
  async (name, props, list) => {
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
    expect(report).toHaveBeenCalledWith(
      new RangeError(`${list} takes a list of rows, 1000 at most, not 1001.`),
    );
    for (const [count, tables] of [
      [3, 1],
      [1001, 0],
      [4, 1],
    ] as const) {
      setData({ rows: many(count) });
      expect(container.querySelectorAll("table")).toHaveLength(tables);
      expect(container.textContent).toContain("12A");
    }
    report.mockRestore();
  },
);

const hostOf = (container: Element) => (Drawn: A2uiRenderer) =>
  draw(
    <StrictMode>
      <Drawn {...({} as A2uiRendererProps)} />
    </StrictMode>,
    container,
  );

test("says that a component could not be loaded, and tries again on the next surface", async () => {
  const report = vi.spyOn(globalThis, "reportError").mockImplementation(() => {});
  const lost = new Error("offline");
  const load = vi.fn(async (): Promise<A2uiRenderer> => () => "Seat");
  load.mockRejectedValueOnce(lost);
  const Seat = loadA2uiRenderer(load);
  const container = document.body.appendChild(document.createElement("div"));
  const show = hostOf(container);
  const stop = show(Seat);
  await expect.poll(() => container.textContent).toBe("This part did not load");
  expect(report).toHaveBeenCalledExactlyOnceWith(lost);
  stop();
  const stopSecond = show(Seat);
  await expect.poll(() => container.textContent).toBe("Seat");
  expect(load).toHaveBeenCalledTimes(2);
  stopSecond();
  dispose = show(Seat);
  expect(container.textContent).toBe("Seat");
  report.mockRestore();
});

test("draws a component whose code arrives late, and what changed meanwhile", async () => {
  const code = Promise.withResolvers<A2uiRenderer>();
  const catalog = {
    ...culmenCatalog,
    components: { Seat: loadA2uiRenderer(() => code.promise) },
  };
  const { container, setData } = mount(
    [{ id: "root", component: "Seat", place: { "@path": "/seat" } }],
    { seat: "12A" },
    { catalog },
  );
  expect(container.querySelector(".culmen-a2ui-surface__pending")).not.toBeNull();
  setData({ seat: "4C" });
  code.resolve(({ node }) => String(node.props["place"]));
  await expect.poll(() => container.textContent).toBe("4C");
  setData({ seat: "5D" });
  expect(container.textContent).toBe("5D");
});

test("draws again only the component whose value changed", async () => {
  const drawn: string[] = [];
  const counted = (name: string): A2uiRenderer => {
    const Drawn = culmenCatalog.components[name]!;
    return (props) => {
      drawn.push(props.node.id);
      return <Drawn {...props} />;
    };
  };
  const catalog = {
    ...culmenCatalog,
    components: Object.fromEntries(["Card", "Text", "Tabs"].map((name) => [name, counted(name)])),
  };
  const { container, setData } = mount(
    [
      { id: "root", component: "Card", title: "Trip", children: ["tabs", "price"] },
      { id: "price", component: "Text", children: { "@path": "/price" } },
      {
        id: "tabs",
        component: "Tabs",
        label: "Trip",
        items: [{ value: "a", label: "Out", content: ["seat"] }],
      },
      { id: "seat", component: "Text", children: { "@path": "/seat" } },
    ],
    { seat: "12A", price: "9" },
    { catalog },
  );
  await expect.poll(() => container.textContent).toBe("TripOut12A9");
  drawn.length = 0;
  setData({ seat: "4C", price: "9" });
  expect(new Set(drawn)).toEqual(new Set(["seat"]));
  drawn.length = 0;
  setData({ seat: "4C", price: "8" });
  expect(new Set(drawn)).toEqual(new Set(["price"]));
  expect(container.textContent).toBe("TripOut4C8");
});

test("keeps a list the same while another value of its component changes", () => {
  const stops = defineSpec({
    ...cardSpec,
    data: {
      title: { type: "content", holds: "The title" },
      stops: {
        type: "list",
        holds: "The stops",
        of: { name: { type: "string", holds: "Its name", required: true } },
      },
    },
  });
  const seen: Record<string, unknown>[] = [];
  const { setData } = mount(
    [{ id: "root", component: "Stops", title: { "@path": "/title" }, stops: [{ name: "Oslo" }] }],
    { title: "Out" },
    {
      catalog: {
        ...culmenCatalog,
        components: {
          Stops: createA2uiRenderer(stops, (props) => {
            seen.push(props);
            return null;
          }),
        },
      },
    },
  );
  const first = seen.at(-1)!;
  setData({ title: "Back" });
  expect(seen.at(-1)).toMatchObject({ title: "Back", stops: [{ name: "Oslo" }] });
  expect(seen.at(-1)!["stops"]).toBe(first["stops"]);
});

test("tells the agent that a person pressed a button that also copies", async () => {
  vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
  const { container, onMessage } = mount(
    [
      {
        id: "root",
        component: "CopyButton",
        value: "sk-4f9a",
        action: { event: { name: "copied" } },
      },
    ],
    {},
  );
  await expect.poll(() => container.querySelector("button")).not.toBeNull();
  await userEvent.click(container.querySelector("button")!);
  expect(onMessage).toHaveBeenCalledOnce();
  expect(navigator.clipboard.writeText).toHaveBeenCalledWith("sk-4f9a");
  vi.restoreAllMocks();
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
