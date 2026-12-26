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
  type A2uiSurface as A2uiSurfaceModel,
  type A2uiSurfaces,
  type A2uiValue,
} from "@culmen/core/adapters/a2ui";
import type { A2uiComponent } from "@culmen/core/adapters/a2ui-messages";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { A2uiSurface, a2uiBasicCatalog, type A2uiSurfaceProps } from "./a2ui-surface.tsx";

describeA2uiSurface(
  (props, container) => {
    const dispose = render(() => <A2uiSurface {...props} />, container);
    flush();
    return dispose;
  },
  {
    renderLive: (props, container) => {
      const [surface, setSurface] = createSignal(props.surface);
      const dispose = render(() => <A2uiSurface {...props} surface={surface()} />, container);
      flush();
      return {
        update: (next) => {
          setSurface(next);
          flush();
        },
        dispose,
      };
    },
  },
);

afterEach(() => document.body.replaceChildren());

const mount = (surfaces: A2uiSurfaces) => {
  const [state, setState] = createSignal(surfaces);
  const container = document.createElement("div");
  document.body.append(container);
  const dispose = render(
    () => (
      <A2uiSurface
        surface={state()["booking"]!}
        onDataChange={(path, value) =>
          setState((current) =>
            applyA2uiMessage(current, {
              version: "1.0",
              updateDataModel: { surfaceId: "booking", path, value },
            }),
          )
        }
      />
    ),
    container,
  );
  flush();
  return { container, dispose, setState };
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
  container.querySelectorAll<HTMLElement>(".culmen-tabs__tab")[1]!.click();
  flush();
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
  boxes[1]!.click();
  flush();
  boxes[0]!.click();
  flush();
  expect(boxes.map((box) => box.checked)).toEqual([false, true]);
  dispose();
});

test("shows a field's failed check once edited and disables a button whose check fails", () => {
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
  input.value = "A";
  input.dispatchEvent(new InputEvent("input", { bubbles: true }));
  flush();
  expect([error(), button.disabled]).toEqual([undefined, false]);
  input.value = "";
  input.dispatchEvent(new InputEvent("input", { bubbles: true }));
  flush();
  expect([error(), button.disabled, input.getAttribute("aria-invalid")]).toEqual([
    "Enter a name",
    true,
    "true",
  ]);
  dispose();
});

test("runs a button's local function call with the app's own function", async () => {
  const share = vi.fn();
  const container = document.createElement("div");
  document.body.append(container);
  const dispose = render(
    () => (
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
      />
    ),
    container,
  );
  flush();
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
  const container = document.createElement("div");
  document.body.append(container);
  const surface = {
    ...a2uiSurfaceFixture,
    data,
    components: Object.fromEntries(components.map((component) => [component.id, component])),
  };
  const [current, setCurrent] = createSignal<A2uiSurfaceModel>(surface);
  const dispose = render(() => <A2uiSurface {...props} surface={current()} />, container);
  flush();
  return {
    container,
    dispose,
    update: (change: Partial<A2uiSurfaceModel>) => {
      setCurrent((before) => ({ ...before, ...change }));
      flush();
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

test("keeps a field and its focus when its visibility and the catalogs change", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const [data, setData] = createSignal<A2uiValue>({});
  const field = {
    id: "root",
    component: "TextField",
    label: "Name",
    "@accessibility": { hidden: { "@path": "/hidden" } },
  };
  const dispose = render(
    () => (
      <A2uiSurface
        surface={{ ...a2uiSurfaceFixture, data: data(), components: { root: field } }}
        catalogs={{
          [a2uiBasicCatalogId]: {
            ...a2uiBasicCatalog,
            components: { TextField: () => <input aria-label="Name" /> },
          },
        }}
      />
    ),
    container,
  );
  flush();
  const input = container.querySelector("input")!;
  input.focus();
  setData({ hidden: false });
  flush();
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
  const container = document.createElement("div");
  document.body.append(container);
  const dispose = render(() => <A2uiSurface surface={media} />, container);
  flush();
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
  const container = document.createElement("div");
  document.body.append(container);
  const dispose = render(
    () => <A2uiSurface surface={media} media={["https://cdn.example.com"]} />,
    container,
  );
  flush();
  expect(container.querySelector("img")!.getAttribute("src")).toBe(
    "https://cdn.example.com/room.png?session=secret",
  );
  expect(container.querySelector("video")).toBeNull();
  expect(container.querySelectorAll("a").length).toBe(1);
  dispose();
});
