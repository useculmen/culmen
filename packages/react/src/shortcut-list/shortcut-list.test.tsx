import "@culmen/css/dialog.css";
import "@culmen/css/shortcut-list.css";
import { describeShortcutList, shortcutListFixture } from "@culmen/conformance/shortcut-list";
import { registerShortcut, useShortcut } from "@ui-sdk/react/shortcuts";
import { act, Profiler, StrictMode, useState, type ReactNode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Dialog } from "../dialog/index.ts";
import { mount, mountWith } from "../story-support/mount.tsx";
import { ShortcutList } from "./shortcut-list.tsx";

const ignore = () => {};

describeShortcutList(({ class: className, ...props }, container) =>
  mount(
    <ShortcutList shortcuts={shortcutListFixture} {...props} className={className} />,
    container,
  ),
);

const disposers: (() => void)[] = [];

afterEach(() => {
  for (const dispose of disposers.splice(0)) dispose();
});

const show = (element: ReactNode, isStrict = false) =>
  disposers.push(mount(isStrict ? <StrictMode>{element}</StrictMode> : element, document.body));

const register = (keys: string, description?: string) =>
  disposers.push(registerShortcut(keys, ignore, description === undefined ? {} : { description }));

const terms = () => [...document.querySelectorAll("dt")].map((term) => term.textContent);

const Shortcut = ({ keys, description }: { keys: string; description: string }) => {
  useShortcut(keys, ignore, { description });
  return null;
};

test("lists the registered shortcuts that have a description", () => {
  register("g", "Go to the inbox");
  register("x");
  show(<ShortcutList />);
  expect(terms()).toEqual(["Go to the inbox"]);
  expect(document.querySelector("kbd")?.textContent).toContain("G");
});

const Screen = () => {
  useShortcut("p", ignore, { description: "Parent" });
  return (
    <>
      <Shortcut keys="a" description="Before" />
      <ShortcutList />
      <Shortcut keys="b" description="After" />
    </>
  );
};

test.each([false, true])(
  "lists shortcuts that a sibling and a parent register in the same draw, strict %s",
  async (isStrict) => {
    show(<Screen />, isStrict);
    await expect.poll(terms).toEqual(["Before", "After", "Parent"]);
  },
);

test("leaves out the shortcuts of a screen that goes away as the list appears", async () => {
  const { dispose, set } = mountWith(
    false,
    (isHelp) => (isHelp ? <ShortcutList /> : <Shortcut keys="o" description="Open" />),
    document.body,
  );
  disposers.push(dispose);
  await new Promise(requestAnimationFrame);
  set(true);
  await expect.poll(terms).toEqual([]);
});

function Help() {
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState<HTMLElement | null>(null);
  useShortcut("?", () => setOpen(true), { description: "Show keyboard shortcuts" });
  useShortcut("mod+enter", ignore, { description: "Send", layer: () => panel });
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger>Help</Dialog.Trigger>
      <Dialog.Content ref={setPanel}>
        <Dialog.Title>Keyboard shortcuts</Dialog.Title>
        <ShortcutList />
      </Dialog.Content>
    </Dialog.Root>
  );
}

test.each([false, true])(
  "keeps the page's shortcuts in a dialog, with a late one and the dialog's own, strict %s",
  async (isStrict) => {
    show(<Help />, isStrict);
    await userEvent.click(page.getByRole("button", { name: "Help" }));
    const shown = ["Show keyboard shortcuts", "Send"];
    await expect.poll(terms).toEqual(shown);
    await userEvent.keyboard("{Escape}");
    await expect.poll(terms).toEqual([]);
    register("l", "Late");
    await userEvent.keyboard("?");
    await expect.poll(() => terms().toSorted()).toEqual([...shown, "Late"].toSorted());
  },
);

test("draws once when nothing was registered after the first draw", async () => {
  register("g", "Go to the inbox");
  const draw = vi.fn();
  show(
    <Profiler id="list" onRender={draw}>
      <ShortcutList />
    </Profiler>,
  );
  await new Promise(requestAnimationFrame);
  expect(draw).toHaveBeenCalledOnce();
});

test("hydrates an empty server list and then fills it", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = renderToString(<ShortcutList />);
  expect(host.querySelector("dl")!.childElementCount).toBe(0);
  register("g", "Go to the inbox");
  const recovered = vi.fn();
  const root = await act(async () =>
    hydrateRoot(host, <ShortcutList />, { onRecoverableError: recovered }),
  );
  expect(terms()).toEqual(["Go to the inbox"]);
  expect(recovered).not.toHaveBeenCalled();
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
  host.remove();
});
