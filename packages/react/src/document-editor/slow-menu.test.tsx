import { mount } from "../story-support/mount.tsx";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import "@culmen/css/document-editor.css";
import { DocumentEditor } from "./document-editor.tsx";

const { promise: loaded, resolve: finishLoading } = Promise.withResolvers<void>();

vi.mock(import("./insert-menu.tsx"), async (load) => {
  await loaded;
  return load();
});

let dispose: (() => void) | undefined;

afterEach(() => dispose?.());

test("opens the menu for a / typed before the menu has loaded", async () => {
  dispose = mount(<DocumentEditor aria-label="Plan" />, document.body);
  const page = await vi.waitFor(() => {
    const found = document.querySelector<HTMLElement>(".ProseMirror");
    expect(found).not.toBeNull();
    return found!;
  });
  await userEvent.click(page);
  await userEvent.keyboard("/tab");
  expect(document.querySelector('[role="option"]')).toBeNull();
  finishLoading();
  await vi.waitFor(() =>
    expect([...document.querySelectorAll('[role="option"]')].map((o) => o.textContent)).toEqual([
      "Table",
    ]),
  );
});
