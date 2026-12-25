import "@culmen/css/button.css";
import "@culmen/css/card.css";
import "@culmen/css/checkbox.css";
import "@culmen/css/dialog.css";
import "@culmen/css/field.css";
import "@culmen/css/link.css";
import "@culmen/css/markdown.css";
import "@culmen/css/radio-group.css";
import "@culmen/css/skeleton.css";
import "@culmen/css/slider.css";
import "@culmen/css/tabs.css";
import "@culmen/css/text-area.css";
import "@culmen/css/text-field.css";
import "@culmen/css/a2ui-surface.css";
import { a2uiSurfaceFixture } from "@culmen/conformance/a2ui-fixtures";
import { drawnIcon } from "@culmen/conformance/markup";
import { describeA2uiSurface } from "@culmen/conformance/a2ui-surface";
import { changeAs } from "@culmen/core";
import {
  a2uiBasicCatalogId,
  applyA2uiMessage,
  writeA2uiData,
  type A2uiSurface as A2uiSurfaceModel,
  type A2uiSurfaces,
  type A2uiValue,
} from "@culmen/core/adapters/a2ui";
import type { A2uiComponent } from "@culmen/core/adapters/a2ui-messages";
import { lazy, useState } from "react";
import { flushSync } from "react-dom";
import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { mount as draw, mountWith as drawWith } from "../story-support/mount.tsx";
import {
  A2uiSurface,
  a2uiBasicCatalog,
  type A2uiCatalogs,
  type A2uiRenderer,
  type A2uiSurfaceProps,
} from "./index.ts";

describeA2uiSurface(
  ({ class: className, ...props }, container) =>
    draw(<A2uiSurface {...props} className={className} />, container),
  {
    renderLive: ({ class: className, ...props }, container) => {
      const { dispose, set } = drawWith(
        props.surface,
        (surface) => <A2uiSurface {...props} className={className} surface={surface} />,
        container,
      );
      return { update: set, dispose };
    },
  },
);

afterEach(() => document.body.replaceChildren());

const mount = (surfaces: A2uiSurfaces) => {
  const container = document.body.appendChild(document.createElement("div"));
  const App = () => {
    const [state, setState] = useState(surfaces);
    return (
      <A2uiSurface
        surface={state["booking"]!}
        onDataChange={(path, value) =>
          setState((current) =>
            applyA2uiMessage(current, {
              version: "1.0",
              updateDataModel: { surfaceId: "booking", path, value },
            }),
          )
        }
      />
    );
  };
  return { container, dispose: draw(<App />, container) };
};

test("renders a template child for each item and skips unknown components", () => {
  const { container, dispose } = mount({
    booking: {
      ...a2uiSurfaceFixture,
      data: { times: [{ label: "18:00" }, { label: "19:30" }] },
      components: {
        root: {
          id: "root",
          component: "List",
          children: { componentId: "time", path: "/times" },
        },
        time: { id: "time", component: "Text", text: { "@path": "label" } },
        map: { id: "map", component: "Map" },
      },
    },
  });
  expect(
    [...container.querySelectorAll(".culmen-a2ui-surface__text")].map((node) => node.textContent),
  ).toEqual(["18:00", "19:30"]);
  dispose();
});

const dateInput = (id: string, props: object) => ({
  [id]: { id, component: "DateTimeInput", label: id, value: { "@path": `/${id}` }, ...props },
});

test("draws a day as a date picker and a time as a time field", async () => {
  const { container, dispose } = mount({
    booking: {
      ...a2uiSurfaceFixture,
      data: { day: "2027-01-15", time: "09:30:00" },
      components: {
        root: { id: "root", component: "Column", children: ["day", "time"] },
        ...dateInput("day", { enableDate: true, max: "2027-01-31" }),
        ...dateInput("time", { enableTime: true }),
      },
    },
  });
  await expect.poll(() => container.querySelector(".culmen-date-picker")).not.toBeNull();
  const segments = container.querySelectorAll<HTMLInputElement>(".culmen-time-field input");
  expect(Array.from(segments, ({ value }) => value).slice(0, 2)).toEqual(["09", "30"]);
  expect(container.querySelector("[type=date], [type=time]")).toBeNull();
  const day = page.getByRole("textbox", { name: "day" });
  await userEvent.fill(day, "1/20/2027");
  await userEvent.keyboard("{Enter}");
  await expect.element(day).toHaveValue("01/20/2027");
  dispose();
});

const dialog = () =>
  document.querySelector(".culmen-dialog .culmen-a2ui-surface__text")?.textContent;

test("shows the tab and modal content that components refer to by id", async () => {
  const { container, dispose } = mount({
    booking: {
      ...a2uiSurfaceFixture,
      components: {
        root: { id: "root", component: "Column", children: ["tabs", "modal"] },
        tabs: {
          id: "tabs",
          component: "Tabs",
          "@accessibility": { label: "Menu" },
          tabs: [
            { title: "Lunch", child: "lunch" },
            { title: "Dinner", child: "dinner" },
          ],
        },
        lunch: { id: "lunch", component: "Text", text: "Soup" },
        dinner: { id: "dinner", component: "Text", text: "Stew" },
        modal: { id: "modal", component: "Modal", trigger: "open", content: "dinner" },
        open: { id: "open", component: "Button", child: "openLabel" },
        openLabel: { id: "openLabel", component: "Text", text: "Details" },
      },
    },
  });
  const panel = () => container.querySelector(".culmen-tabs__panel:not([hidden])")?.textContent;
  await expect.poll(panel).toBe("Soup");
  flushSync(() => container.querySelectorAll<HTMLElement>(".culmen-tabs__tab")[1]!.click());
  expect(panel()).toBe("Stew");
  const trigger = container.querySelector<HTMLButtonElement>(".culmen-button")!;
  for (const press of ["{Enter}", " "]) {
    trigger.focus();
    await userEvent.keyboard(press);
    await expect.poll(dialog).toBe("Stew");
    await userEvent.keyboard("{Escape}");
    await expect.poll(dialog).toBeUndefined();
    await expect.poll(() => document.activeElement).toBe(trigger);
  }
  dispose();
});

test("writes the selected choices as a list", () => {
  const { container, dispose } = mount({
    booking: {
      ...a2uiSurfaceFixture,
      data: { extras: ["wine"] },
      components: {
        root: {
          id: "root",
          component: "ChoicePicker",
          label: "Extras",
          variant: "multipleSelection",
          value: { "@path": "/extras" },
          options: [
            { label: "Wine", value: "wine" },
            { label: "Dessert", value: "dessert" },
          ],
        },
      },
    },
  });
  const boxes = [...container.querySelectorAll<HTMLInputElement>("input[type=checkbox]")];
  expect(boxes.map((box) => box.checked)).toEqual([true, false]);
  flushSync(() => boxes[1]!.click());
  flushSync(() => boxes[0]!.click());
  expect(boxes.map((box) => box.checked)).toEqual([false, true]);
  dispose();
});

test("shows a field's failed check once edited and disables a button whose check fails", async () => {
  const filled = { "@call": "required", args: { value: { "@path": "/name" } } };
  const { container, dispose } = mount({
    booking: {
      ...a2uiSurfaceFixture,
      data: { name: "" },
      components: {
        root: { id: "root", component: "Column", children: ["name", "submit"] },
        name: {
          id: "name",
          component: "TextField",
          label: "Name",
          value: { "@path": "/name" },
          "@checks": [{ condition: filled, message: "Enter a name" }],
        },
        submit: {
          id: "submit",
          component: "Button",
          child: "label",
          "@checks": [{ condition: filled, message: "Enter a name" }],
        },
        label: { id: "label", component: "Text", text: "Book" },
      },
    },
  });
  const input = container.querySelector("input")!;
  const button = container.querySelector("button")!;
  const error = () => container.querySelector(".culmen-field__error")?.textContent;
  expect([error(), button.disabled]).toEqual([undefined, true]);
  await userEvent.fill(input, "A");
  expect([error(), button.disabled]).toEqual([undefined, false]);
  await userEvent.fill(input, "");
  expect([error(), button.disabled, input.getAttribute("aria-invalid")]).toEqual([
    "Enter a name",
    true,
    "true",
  ]);
  dispose();
});

test("runs a button's local function call with the app's own function", async () => {
  const share = vi.fn();
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = draw(
    <A2uiSurface
      catalogs={{
        [a2uiBasicCatalogId]: {
          ...a2uiBasicCatalog,
          functions: { share: { run: share, requiresUserActivation: true } },
        },
      }}
      surface={{
        ...a2uiSurfaceFixture,
        data: { name: "Ada" },
        components: {
          root: {
            id: "root",
            component: "Button",
            child: "label",
            action: { functionCall: { "@call": "share", args: { who: { "@path": "/name" } } } },
          },
          label: { id: "label", component: "Text", text: "Share" },
        },
      }}
    />,
    container,
  );
  const button = container.querySelector("button")!;
  button.click();
  expect(share).not.toHaveBeenCalled();
  await userEvent.click(button);
  expect(share).toHaveBeenCalledExactlyOnceWith({ who: "Ada" });
  dispose();
});

test("draws a named icon and a path icon with no setup", async () => {
  const { container, dispose } = mount({
    booking: {
      ...a2uiSurfaceFixture,
      components: {
        root: { id: "root", component: "Row", children: ["send", "custom"] },
        send: { id: "send", component: "Icon", name: "send" },
        custom: { id: "custom", component: "Icon", name: { svgPath: "M4 4h16" } },
      },
    },
  });
  const named = container.querySelector(".culmen-icon")!;
  await expect.poll(() => drawnIcon(named)).toBe("send");
  expect(named.getAttribute("aria-hidden")).toBe("true");
  expect(container.querySelector(".culmen-a2ui-surface__icon path")!.getAttribute("d")).toBe(
    "M4 4h16",
  );
  dispose();
});

const mountWith = (
  components: A2uiComponent[],
  props: Partial<A2uiSurfaceProps> = {},
  data: A2uiValue = {},
) => {
  const container = document.body.appendChild(document.createElement("div"));
  let surface: A2uiSurfaceModel = {
    ...a2uiSurfaceFixture,
    data,
    components: Object.fromEntries(components.map((component) => [component.id, component])),
  };
  const { dispose, set } = drawWith(
    surface,
    (current) => <A2uiSurface {...props} surface={current} />,
    container,
  );
  return {
    container,
    dispose,
    update: (change: Partial<A2uiSurfaceModel>) => {
      surface = { ...surface, ...change };
      set(surface);
    },
  };
};

test("draws simple Markdown in text: a heading, a phrase and a list", () => {
  const { container, dispose } = mountWith([
    { id: "root", component: "Column", children: ["title", "phrase", "list"] },
    { id: "title", component: "Text", text: "## Your *order*" },
    { id: "phrase", component: "Text", text: "Ready **today**", variant: "caption" },
    { id: "list", component: "Text", text: "- Soup\n- Stew" },
  ]);
  const [title, phrase, list] = container.querySelectorAll(".culmen-a2ui-surface__text");
  expect([title!.localName, title!.innerHTML]).toEqual(["h2", "Your <em>order</em>"]);
  expect([phrase!.localName, phrase!.innerHTML]).toEqual(["span", "Ready <strong>today</strong>"]);
  expect([...list!.querySelectorAll("li")].map((item) => item.textContent)).toEqual([
    "Soup",
    "Stew",
  ]);
  dispose();
});

test("gives a component its accessible name, live region and share of the row", () => {
  const { container, dispose } = mountWith([
    { id: "root", component: "Row", children: ["close", "total"] },
    {
      id: "close",
      component: "Button",
      child: "x",
      "@accessibility": { label: "Close", description: "Closes the order" },
    },
    { id: "x", component: "Text", text: "x" },
    {
      id: "total",
      component: "Text",
      text: "5",
      weight: 2,
      "@accessibility": { live: "polite" },
    },
  ]);
  const button = container.querySelector("button")!;
  expect(button.getAttribute("aria-label")).toBe("Close");
  expect(button.getAttribute("aria-description")).toBe("Closes the order");
  const item = container.querySelector<HTMLElement>(".culmen-a2ui-surface__item")!;
  expect(item.getAttribute("aria-live")).toBe("off");
  expect(item.style.flexGrow).toBe("2");
  dispose();
});

test("draws a long text field with its placeholder, and a slider with steps", () => {
  const { container, dispose } = mountWith([
    { id: "root", component: "Column", children: ["note", "size"] },
    { id: "note", component: "TextField", label: "Note", variant: "longText", placeholder: "Any" },
    { id: "size", component: "Slider", label: "Size", min: 10, max: 20, steps: 5, value: 12 },
  ]);
  expect(container.querySelector("textarea")!.placeholder).toBe("Any");
  expect(container.querySelector<HTMLInputElement>("input[type=range]")!.step).toBe("2");
  dispose();
});

const stock = { "@call": "stock", args: { id: { "@path": "/id" } } };
const stockText = [{ id: "root", component: "Text", text: stock }];

test("sends nothing from a binding or a check unless the app allows it", async () => {
  const onMessage = vi.fn();
  const pattern = {
    "@call": "formatString",
    args: { value: "[r-${not(value:regex(value:/pw,pattern:'^h'))}]" },
  };
  const { container, update, dispose } = mountWith(
    [
      { id: "root", component: "Column", children: ["stock", "pw", "send"] },
      { id: "stock", component: "Text", text: stock },
      {
        id: "pw",
        component: "TextField",
        label: "Password",
        value: { "@path": "/pw" },
        "@checks": [{ condition: { "@call": "regex", args: { value: "a", pattern } } }],
      },
      { id: "send", component: "Button", child: "label", action: { functionCall: stock } },
      { id: "label", component: "Text", text: "Send" },
    ],
    { onMessage, onDataChange: (_path, pw) => update({ data: { pw } }) },
    { pw: "" },
  );
  await userEvent.type(container.querySelector("input")!, "hunter2");
  expect(onMessage).not.toHaveBeenCalled();
  await userEvent.click(container.querySelector("button")!);
  expect(onMessage.mock.calls.map(([message]) => message)).toMatchObject([
    { callAgentFunction: { callFunction: { "@call": "stock" } } },
  ]);
  dispose();
});

test("calls an agent's function once while it is wanted, and again for a new surface", () => {
  const onMessage = vi.fn();
  const { container, update, dispose } = mountWith(
    stockText,
    { onMessage, agentFunctions: true },
    { id: 1 },
  );
  update({ sendDataModel: true });
  update({ data: { id: 2 } });
  const calls = () =>
    onMessage.mock.calls.map(([message]) => message.callAgentFunction.callFunction.args);
  expect(calls()).toEqual([{ id: 1 }, { id: 2 }]);
  const { functionCallId } = onMessage.mock.calls[1]![0].callAgentFunction;
  update({ answers: { [functionCallId]: { value: "3 left" } } });
  expect(container.textContent).toBe("3 left");
  update({ answers: {}, components: {} });
  update({ components: { root: stockText[0]! } });
  expect(calls()).toEqual([{ id: 1 }, { id: 2 }, { id: 2 }]);
  dispose();
});

test("reports the errors of bindings when the app allows it, each one once", () => {
  const onMessage = vi.fn();
  const { update, dispose } = mountWith(
    [
      {
        id: "root",
        component: "Text",
        text: { "@call": "regex", args: { value: "a", pattern: "(" } },
      },
    ],
    { onMessage, agentFunctions: true },
  );
  update({ sendDataModel: true });
  expect(onMessage.mock.calls.map(([message]) => message)).toMatchObject([
    { error: { code: "EXPRESSION_ERROR" } },
  ]);
  dispose();
});

test("keeps drawing after text that nests too deeply", () => {
  const { container, update, dispose } = mountWith([
    { id: "root", component: "Text", text: `${">".repeat(3000)}a` },
  ]);
  expect(container.textContent).toContain(">>>a");
  update({ components: { root: { id: "root", component: "Text", text: "Fine" } } });
  expect(container.textContent).toBe("Fine");
  dispose();
});

test("names an icon the agent draws, and says what is wrong with a checkbox", async () => {
  const { container, dispose, update } = mountWith(
    [
      { id: "root", component: "Column", children: ["icon", "terms"] },
      {
        id: "icon",
        component: "Icon",
        name: { svgPath: "M0 0h9" },
        "@accessibility": { label: "Logo" },
      },
      {
        id: "terms",
        component: "CheckBox",
        label: "Terms",
        value: { "@path": "/terms" },
        "@accessibility": { description: "The house rules" },
        "@checks": [{ condition: { "@path": "/terms" }, message: "Accept the terms" }],
      },
    ],
    { onDataChange: (_path, terms) => update({ data: { terms } }) },
    { terms: true },
  );
  expect(container.querySelector("svg")!.getAttribute("aria-label")).toBe("Logo");
  const input = container.querySelector("input")!;
  expect(input.getAttribute("aria-description")).toBe("The house rules");
  await userEvent.click(input);
  expect(input.getAttribute("aria-description")).toBe("Accept the terms The house rules");
  expect(container.querySelector(".culmen-a2ui-surface__error")!.textContent).toBe(
    "Accept the terms",
  );
  dispose();
});

const OwnField: A2uiRenderer = () => <input aria-label="Name" />;

test("keeps a field and its focus when its visibility and the catalogs change", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const field = {
    id: "root",
    component: "TextField",
    label: "Name",
    "@accessibility": { hidden: { "@path": "/hidden" } },
  };
  const { dispose, set } = drawWith<A2uiValue>(
    {},
    (data) => (
      <A2uiSurface
        surface={{ ...a2uiSurfaceFixture, data, components: { root: field } }}
        catalogs={{
          [a2uiBasicCatalogId]: { ...a2uiBasicCatalog, components: { TextField: OwnField } },
        }}
      />
    ),
    container,
  );
  const input = container.querySelector("input")!;
  input.focus();
  set({ hidden: false });
  expect(container.querySelector("input")).toBe(input);
  expect(document.activeElement).toBe(input);
  dispose();
});

test("credits an agent that presses a button", () => {
  const onMessage = vi.fn();
  const { container, dispose } = mountWith(
    [
      { id: "root", component: "Button", child: "label", action: { event: { name: "go" } } },
      { id: "label", component: "Text", text: "Go" },
    ],
    { onMessage },
  );
  changeAs({ source: "agent", agentId: "helper" }, () =>
    container.querySelector("button")!.click(),
  );
  expect(onMessage.mock.calls[0]![1]).toMatchObject({ source: "agent", agentId: "helper" });
  dispose();
});

const media = {
  ...a2uiSurfaceFixture,
  components: {
    root: { id: "root", component: "Column", children: ["photo", "clip", "script"] },
    photo: {
      id: "photo",
      component: "Image",
      url: "https://cdn.example.com/room.png?session=secret",
      description: "The dining room",
    },
    clip: { id: "clip", component: "Video", url: "https://video.example.com/tour.mp4" },
    script: { id: "script", component: "Image", url: "javascript:alert(1)", description: "Menu" },
  },
};

test("shows an agent's media as links and loads none of it by default", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = draw(<A2uiSurface surface={media} />, container);
  expect(container.querySelector("img, video, audio")).toBeNull();
  const links = [...container.querySelectorAll("a")];
  expect(links.map((link) => [link.textContent, link.getAttribute("href"), link.rel])).toEqual([
    ["The dining room", "https://cdn.example.com/room.png?session=secret", "noopener noreferrer"],
    ["video.example.com", "https://video.example.com/tour.mp4", "noopener noreferrer"],
  ]);
  expect(container.textContent).toContain("Menu");
  dispose();
});

test("loads media only from the origins the app allows", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = draw(
    <A2uiSurface surface={media} media={["https://cdn.example.com"]} />,
    container,
  );
  expect(container.querySelector("img")!.getAttribute("src")).toBe(
    "https://cdn.example.com/room.png?session=secret",
  );
  expect(container.querySelector("video")).toBeNull();
  expect(container.querySelectorAll("a").length).toBe(1);
  dispose();
});

const noted = (note: string) => [
  { id: "root", component: "Column", children: ["note", "terms", "size", "days"] },
  { id: "note", component: "TextField", label: "Note", value: note },
  { id: "terms", component: "CheckBox", label: "Terms" },
  { id: "size", component: "Slider", label: "Size", value: 5 },
  {
    id: "days",
    component: "ChoicePicker",
    label: "Days",
    options: [{ label: "Monday", value: "mon" }],
  },
];

test("keeps what a person enters in a control that has no path, until the agent changes it", async () => {
  const { container, dispose, update } = mountWith(noted("a"));
  const [note, terms, size, day] = container.querySelectorAll("input");
  await userEvent.type(note!, "b");
  await userEvent.click(terms!);
  await userEvent.fill(size!, "7");
  await userEvent.click(day!);
  expect([note!.value, terms!.checked, size!.value, day!.checked]).toEqual(["ab", true, "7", true]);
  update({ data: { other: 1 } });
  expect(note!.value).toBe("ab");
  update({ components: Object.fromEntries(noted("c").map((field) => [field.id, field])) });
  expect(container.querySelector("input")).toBe(note);
  expect([note!.value, terms!.checked]).toEqual(["c", true]);
  update({ components: Object.fromEntries(noted("a").map((field) => [field.id, field])) });
  expect(note!.value).toBe("a");
  dispose();
});

test("draws the same component twice when an agent lists it twice", () => {
  const error = vi.spyOn(console, "error");
  const { container, dispose, update } = mountWith([
    { id: "root", component: "Column", children: ["a", "a", "b"] },
    { id: "a", component: "Text", text: "A" },
    { id: "b", component: "Text", text: "B" },
  ]);
  expect(container.textContent).toBe("AAB");
  update({
    components: {
      root: { id: "root", component: "Column", children: ["b", "a"] },
      a: { id: "a", component: "Text", text: "A" },
      b: { id: "b", component: "Text", text: "B" },
    },
  });
  expect(container.textContent).toBe("BA");
  expect(error).not.toHaveBeenCalled();
  error.mockRestore();
  dispose();
});

test("takes a picture away when the app stops allowing its address", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const { dispose, set } = drawWith(
    true,
    (isAllowed) => <A2uiSurface surface={media} media={(url) => (isAllowed ? url : undefined)} />,
    container,
  );
  expect(container.querySelector("img")).not.toBeNull();
  set(false);
  expect(container.querySelector("img, video")).toBeNull();
  set(true);
  expect(container.querySelector("img")).not.toBeNull();
  dispose();
});

const counting = (drawn: string[]): A2uiCatalogs => ({
  [a2uiBasicCatalogId]: {
    ...a2uiBasicCatalog,
    components: Object.fromEntries(
      Object.entries(a2uiBasicCatalog.components).map(([name, render]): [string, A2uiRenderer] => [
        name,
        (props) => {
          drawn.push(props.node.id);
          return render(props);
        },
      ]),
    ),
  },
});

const byId = (list: A2uiComponent[]) => Object.fromEntries(list.map((item) => [item.id, item]));

const rows = (...labels: string[]) => labels.map((label) => ({ label }));

test("draws again only the components that an update changes", async () => {
  const drawn: string[] = [];
  const since = (change: () => void) => {
    drawn.length = 0;
    change();
    return [...drawn];
  };
  const catalogs = counting(drawn);
  const container = document.body.appendChild(document.createElement("div"));
  const all = [
    { id: "root", component: "Card", child: "body" },
    { id: "body", component: "Column", children: ["title", "name", "photo", "list"] },
    { id: "title", component: "Text", text: { "@path": "/title" } },
    { id: "name", component: "TextField", label: "Name", value: { "@path": "/name" } },
    { id: "photo", component: "Image", url: "https://a.example/a.png", description: "A" },
    { id: "list", component: "List", children: { componentId: "row", path: "/rows" } },
    { id: "row", component: "Text", text: { "@path": "label" } },
    { id: "foot", component: "Text", text: "Foot" },
  ];
  let surface: A2uiSurfaceModel = {
    ...a2uiSurfaceFixture,
    data: { title: "Seats", name: "Ada", rows: rows("a", "b", "c") },
    components: byId(all),
  };
  const { dispose, set } = drawWith(
    surface,
    (current) => (
      <A2uiSurface
        surface={current}
        catalogs={{ ...catalogs }}
        media={(url) => url}
        onDataChange={(path, value) => write(path, value)}
      />
    ),
    container,
  );
  const update = (change: Partial<A2uiSurfaceModel>) => {
    surface = { ...surface, ...change };
    set(structuredClone(surface));
  };
  const write = (path: string, value: A2uiValue) =>
    update({ data: writeA2uiData(surface.data, path, value) });

  expect(since(() => update({}))).toEqual([]);
  expect(since(() => write("/title", "Places"))).toEqual(["title"]);
  expect(since(() => write("/rows/1/label", "B"))).toEqual(["row"]);
  expect(since(() => write("/rows", rows("a", "B", "c", "d")))).toEqual(["list", "row"]);
  drawn.length = 0;
  await userEvent.type(container.querySelector("input")!, "m");
  expect(drawn).toEqual(["name"]);
  const relabel = byId(all.map((item) => (item.id === "name" ? { ...item, label: "Who" } : item)));
  expect(since(() => update({ components: relabel }))).toEqual(["name"]);
  const grown = {
    ...relabel,
    body: { id: "body", component: "Column", children: ["foot", "title", "name", "photo", "list"] },
  };
  const input = container.querySelector("input");
  expect(since(() => update({ components: grown }))).toEqual(["body", "foot"]);
  expect(container.querySelector("input")).toBe(input);
  expect(container.textContent).toContain("FootPlacesWho");
  dispose();
});

const withPart = (Part: A2uiRenderer): A2uiCatalogs => ({
  [a2uiBasicCatalogId]: {
    ...a2uiBasicCatalog,
    components: { ...a2uiBasicCatalog.components, Part },
  },
});

const beside = (part: Partial<A2uiComponent>[]): A2uiSurfaceModel => ({
  ...a2uiSurfaceFixture,
  data: {},
  components: byId([
    { id: "root", component: "Column", children: ["name", "part"] },
    { id: "name", component: "TextField", label: "Name", value: "Ada" },
    ...(part as A2uiComponent[]),
  ]),
});

const listed = (items: unknown) => beside([{ id: "part", component: "Part", items } as never]);

test("leaves out an app's own component that fails, and draws it once its data is right", () => {
  const report = vi.spyOn(globalThis, "reportError").mockImplementation(() => {});
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const catalogs = withPart(({ node }) => (
    <p>{(node.props["items"] as string[]).map((item) => item).join()}</p>
  ));
  const container = document.body.appendChild(document.createElement("div"));
  const { dispose, set } = drawWith(
    listed("oops"),
    (surface) => <A2uiSurface surface={surface} catalogs={catalogs} />,
    container,
  );
  expect(container.querySelector("p")).toBeNull();
  expect(container.querySelector("input")).not.toBeNull();
  expect(report).toHaveBeenCalledOnce();
  set(listed(["a", "b"]));
  expect(container.querySelector("p")!.textContent).toBe("a,b");
  report.mockRestore();
  log.mockRestore();
  dispose();
});

test("keeps the rest of the surface while an app's own component loads", async () => {
  const { promise, resolve } = Promise.withResolvers<{ default: A2uiRenderer }>();
  const Late = lazy(() => promise);
  const catalogs = withPart((props) => <Late {...props} />);
  const container = document.body.appendChild(document.createElement("div"));
  const { dispose, set } = drawWith(
    beside([]),
    (surface) => <A2uiSurface surface={surface} catalogs={catalogs} />,
    container,
  );
  const field = container.querySelector("input")!;
  field.focus();
  set(listed([]));
  expect(container.querySelector(".culmen-a2ui-surface__pending")).not.toBeNull();
  expect(document.activeElement).toBe(field);
  resolve({ default: () => <p>Here</p> });
  await expect.poll(() => container.querySelector("p")?.textContent).toBe("Here");
  expect(document.activeElement).toBe(field);
  dispose();
});
