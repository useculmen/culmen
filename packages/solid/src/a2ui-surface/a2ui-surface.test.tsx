import "@culmen/css/button.css";
import "@culmen/css/card.css";
import "@culmen/css/checkbox.css";
import "@culmen/css/dialog.css";
import "@culmen/css/field.css";
import "@culmen/css/link.css";
import "@culmen/css/radio-group.css";
import "@culmen/css/slider.css";
import "@culmen/css/tabs.css";
import "@culmen/css/text-field.css";
import "@culmen/css/a2ui-surface.css";
import { describeA2uiSurface, a2uiSurfaceFixture } from "@culmen/conformance/a2ui-surface";
import { applyA2uiMessage, type A2uiSurfaces } from "@culmen/core/adapters/a2ui";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { A2uiSurface } from "./a2ui-surface.tsx";

describeA2uiSurface((props, container) => {
  const dispose = render(() => <A2uiSurface {...props} />, container);
  flush();
  return dispose;
});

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
            applyA2uiMessage(current, { updateDataModel: { surfaceId: "booking", path, value } }),
          )
        }
      />
    ),
    container,
  );
  flush();
  return { container, dispose, setState };
};

test("keeps the same controls when the data model changes", () => {
  const { container, dispose, setState } = mount({ booking: a2uiSurfaceFixture });
  const input = container.querySelector("input")!;
  setState((current) =>
    applyA2uiMessage(current, {
      updateDataModel: { surfaceId: "booking", path: "/name", value: "Grace" },
    }),
  );
  flush();
  expect(container.querySelector("input")).toBe(input);
  expect(input.value).toBe("Grace");
  dispose();
});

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
        time: { id: "time", component: "Text", text: { path: "label" } },
        map: { id: "map", component: "Map" },
      },
    },
  });
  expect(
    [...container.querySelectorAll(".culmen-a2ui-surface__text")].map((node) => node.textContent),
  ).toEqual(["18:00", "19:30"]);
  dispose();
});

test("shows the tab and modal content that components refer to by id", async () => {
  const { container, dispose } = mount({
    booking: {
      ...a2uiSurfaceFixture,
      components: {
        root: { id: "root", component: "Column", children: ["tabs", "modal"] },
        tabs: {
          id: "tabs",
          component: "Tabs",
          accessibility: { label: "Menu" },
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
  expect(panel()).toBe("Soup");
  container.querySelectorAll<HTMLElement>(".culmen-tabs__tab")[1]!.click();
  flush();
  expect(panel()).toBe("Stew");
  container.querySelector<HTMLButtonElement>(".culmen-button")!.click();
  flush();
  await expect.poll(() => document.querySelector(".culmen-dialog")?.textContent).toBe("Stew");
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
          value: { path: "/extras" },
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
  const filled = { call: "required", args: { value: { path: "/name" } } };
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
          value: { path: "/name" },
          checks: [{ condition: filled, message: "Enter a name" }],
        },
        submit: {
          id: "submit",
          component: "Button",
          child: "label",
          checks: [{ condition: filled, message: "Enter a name" }],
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

test("runs a button's local function call with the app's actions", () => {
  const share = vi.fn();
  const container = document.createElement("div");
  document.body.append(container);
  const dispose = render(
    () => (
      <A2uiSurface
        actions={{ share }}
        surface={{
          ...a2uiSurfaceFixture,
          data: { name: "Ada" },
          components: {
            root: {
              id: "root",
              component: "Button",
              child: "label",
              action: { functionCall: { call: "share", args: { who: { path: "/name" } } } },
            },
            label: { id: "label", component: "Text", text: "Share" },
          },
        }}
      />
    ),
    container,
  );
  flush();
  container.querySelector("button")!.click();
  expect(share).toHaveBeenCalledWith({ who: "Ada" });
  dispose();
});

test("draws a named icon from the sprite and a path icon inline", () => {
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
  expect(named.querySelector("use")!.getAttribute("href")).toBe("#send");
  expect(named.getAttribute("aria-hidden")).toBe("true");
  expect(container.querySelector(".culmen-a2ui-surface__icon path")!.getAttribute("d")).toBe(
    "M4 4h16",
  );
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
