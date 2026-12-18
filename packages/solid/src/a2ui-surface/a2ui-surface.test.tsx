import "@culmen/css/button.css";
import "@culmen/css/card.css";
import "@culmen/css/checkbox.css";
import "@culmen/css/field.css";
import "@culmen/css/text-field.css";
import "@culmen/css/a2ui-surface.css";
import { describeA2uiSurface, a2uiSurfaceFixture } from "@culmen/conformance/a2ui-surface";
import { applyA2uiMessage, type A2uiSurfaces } from "@culmen/core/adapters/a2ui";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test } from "vitest";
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
