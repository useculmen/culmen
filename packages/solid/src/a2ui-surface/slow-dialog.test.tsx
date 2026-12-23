import "@culmen/css/dialog.css";
import { a2uiSurfaceFixture } from "@culmen/conformance/a2ui-fixtures";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { A2uiSurface } from "./a2ui-surface.tsx";

const loading = vi.hoisted(() => Promise.withResolvers<void>());

vi.mock(import("./modal-dialog.tsx"), async (load) => {
  await loading.promise;
  return load();
});

const components = {
  root: { id: "root", component: "Column", children: ["left", "escaped", "waited"] },
  ...Object.fromEntries(
    ["left", "escaped", "waited"].flatMap((id) => [
      [id, { id, component: "Modal", trigger: `${id}-open`, content: `${id}-text` }],
      [`${id}-open`, { id: `${id}-open`, component: "Button", child: `${id}-text` }],
      [`${id}-text`, { id: `${id}-text`, component: "Text", text: id }],
    ]),
  ),
};

const shown = () =>
  [...document.querySelectorAll(".culmen-dialog .culmen-a2ui-surface__text")].map(
    ({ textContent }) => textContent,
  );

test("a dialog that is still loading opens only for a person who waits for it", async () => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => <A2uiSurface surface={{ ...a2uiSurfaceFixture, components }} />,
    container,
  );
  onTestFinished(() => {
    dispose();
    container.remove();
  });
  flush();
  const [left, escaped, waited] = container.querySelectorAll("button");
  left!.focus();
  await userEvent.keyboard("{Enter}{Tab}");
  expect(document.activeElement).toBe(escaped);
  await userEvent.keyboard("{Enter}{Escape}");
  waited!.click();
  expect(document.querySelector(".culmen-dialog")).toBeNull();
  loading.resolve();
  await expect.poll(shown).toEqual(["waited"]);
});
