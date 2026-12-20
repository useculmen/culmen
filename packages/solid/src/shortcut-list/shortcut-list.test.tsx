import "@culmen/css/shortcut-list.css";
import { describeShortcutList, shortcutListFixture } from "@culmen/conformance/shortcut-list";
import { registerShortcut } from "@ui-sdk/solid/shortcuts";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { expect, test } from "vitest";
import { ShortcutList } from "./shortcut-list.tsx";

const ignore = () => {};

describeShortcutList((props, container) => {
  const dispose = render(
    () => <ShortcutList shortcuts={shortcutListFixture} {...props} />,
    container,
  );
  flush();
  return dispose;
});

test("lists the registered shortcuts that have a description", () => {
  const off = [
    registerShortcut("g", ignore, { description: "Go to the inbox" }),
    registerShortcut("x", ignore),
  ];
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(() => <ShortcutList />, host);
  flush();
  expect([...host.querySelectorAll("dt")].map((term) => term.textContent)).toEqual([
    "Go to the inbox",
  ]);
  expect(host.querySelector("kbd")?.textContent).toContain("G");
  dispose();
  off.forEach((unregister) => unregister());
  host.remove();
});
