import "@culmen/css/live-view.css";
import "@culmen/tokens/theme.css";
import {
  screenNodes,
  sharedAnnouncer,
  type LiveViewControl,
  type ScreenInput,
  type ScreenNode,
} from "@culmen/core";
import * as screen from "@culmen/core/engines/screen-tree";
import { createRemotePage } from "@culmen/conformance/samples/remote-page";
import axe from "axe-core";
import { StrictMode, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { afterEach, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";
import { mount as mountElement, mountWith } from "../story-support/mount.tsx";
import { RemotePicture } from "../story-support/remote-page.tsx";
import { LiveView } from "./live-view.tsx";

vi.mock(import("@culmen/core/engines/screen-tree"), { spy: true });

let dispose = () => {};

afterEach(() => {
  dispose();
  Reflect.deleteProperty(document, Symbol.for("@culmen/core/announcer"));
  document.body.replaceChildren();
});

const node = (id: string) => document.querySelector<HTMLInputElement>(`[data-screen-id="${id}"]`)!;

const mount = (tree: ScreenNode[], control: LiveViewControl = "person") => {
  let given: { tree: ScreenNode[]; control: LiveViewControl; focused?: string } = { tree, control };
  const onScreenInput = vi.fn<(input: ScreenInput) => void>();
  document.body.classList.add("culmen");
  const mounted = mountWith(
    given,
    (props) => (
      <StrictMode>
        <LiveView title="Browser" {...props} onScreenInput={(input) => onScreenInput(input)}>
          <canvas />
        </LiveView>
      </StrictMode>
    ),
    document.body,
  );
  dispose = mounted.dispose;
  const update = (next: Partial<typeof given>) => mounted.set((given = { ...given, ...next }));
  return {
    onScreenInput,
    setTree: (next: ScreenNode[]) => update({ tree: next }),
    setFocused: (id: string) => update({ focused: id }),
    setControl: (next: LiveViewControl) => update({ control: next }),
  };
};

const field = (value: string): ScreenNode[] => [
  { id: "a", role: "textbox", name: "Pieces", value },
  { id: "b", role: "button", name: "Send" },
];

test("the page can be read but not used while the agent has control", async () => {
  const { onScreenInput, setControl } = mount(field("120"), "agent");
  expect(node("a").closest("[inert]")).toBeNull();
  expect(node("a").readOnly).toBe(true);
  node("b").click();
  expect(onScreenInput).not.toHaveBeenCalled();
  await userEvent.tab();
  await userEvent.tab();
  expect(document.activeElement?.closest(".culmen-live-view__tree") ?? null).toBeNull();
  setControl("person");
  node("b").click();
  expect(onScreenInput).toHaveBeenCalledWith({ type: "press", id: "b" });
});

test("keeps what the person types while older pictures of the page arrive", async () => {
  const { onScreenInput, setTree } = mount(field(""));
  const input = node("a");
  input.focus();
  await userEvent.keyboard("12");
  setTree(field("1"));
  expect(input.value).toBe("12");
  expect(node("a")).toBe(input);
  await userEvent.keyboard("0{Enter}");
  expect(onScreenInput.mock.calls.map(([sent]) => sent).slice(-2)).toEqual([
    { type: "change", id: "a", value: "120" },
    { type: "key", id: "a", key: "Enter" },
  ]);
  setTree(field("120.0"));
  await expect.poll(() => input.value, { timeout: 3000 }).toBe("120.0");
});

test("puts a check back when the page refuses it", async () => {
  const { onScreenInput } = mount([
    {
      id: "c",
      role: "checkbox",
      name: "Express",
      checked: false,
      box: { x: 0, y: 0, width: 0.1, height: 0.1 },
    },
  ]);
  await userEvent.click(node("c"));
  expect(onScreenInput).toHaveBeenLastCalledWith({ type: "check", id: "c", checked: true });
  expect(node("c").checked).toBe(true);
  await expect.poll(() => node("c").checked, { timeout: 3000 }).toBe(false);
});

test("follows focus into a dialog and back, and leaves the page behind it alone", () => {
  const { setFocused, setTree } = mount(field("1"));
  node("b").focus();
  const dialog: ScreenNode = {
    id: "d",
    role: "dialog",
    name: "Send it?",
    children: [{ id: "yes", role: "button", name: "Yes" }],
  };
  setTree([...field("1"), dialog]);
  setFocused("yes");
  expect(document.activeElement).toBe(node("yes"));
  expect(node("b").matches("[inert]")).toBe(true);
  expect(node("yes").closest("[inert]")).toBeNull();
  setFocused("b");
  setTree(field("1"));
  expect(document.activeElement).toBe(node("b"));
  const other = document.body.appendChild(document.createElement("button"));
  other.focus();
  setFocused("a");
  expect(document.activeElement).toBe(other);
});

const sent = ({ onScreenInput }: ReturnType<typeof mount>) =>
  onScreenInput.mock.calls.map(([input]) => input);

const secret = (value?: string): ScreenNode[] => [
  { id: "p", role: "textbox", name: "Password", secret: true, ...(value === "" && { value }) },
];

const hold = (id: string) =>
  node(id).dispatchEvent(
    new KeyboardEvent("keydown", { key: "Enter", repeat: true, bubbles: true, cancelable: true }),
  );

const at = (y: number) => ({ x: 0, y, width: 0.2, height: 0.1 });

const tick = (value: string, count: number): ScreenNode[] => [
  ...field(value),
  { id: "t", role: "text", name: `${count}` },
];

test("focus stays where the person puts it while the page answers late", async () => {
  const view = mount(tick("", 0));
  view.setFocused("a");
  node("a").focus();
  await userEvent.tab();
  view.setTree(tick("", 1));
  expect(document.activeElement).toBe(node("b"));
  await userEvent.tab({ shift: true });
  view.setFocused("b");
  expect(document.activeElement).toBe(node("a"));
  expect(sent(view)).toEqual([
    { type: "focus", id: "b" },
    { type: "focus", id: "a" },
  ]);
  await expect.poll(() => document.activeElement, { timeout: 3000 }).toBe(node("b"));
});

test("leaves focus alone after the person clicks away", async () => {
  const view = mount(tick("", 0));
  node("a").focus();
  node("a").blur();
  await Promise.resolve();
  view.setTree(tick("", 1));
  expect(document.activeElement).toBe(document.body);
});

test("moves focus to the screen when the focused field can no longer take it", () => {
  const view = mount(field(""));
  node("a").focus();
  const [first, second] = field("") as [ScreenNode, ScreenNode];
  view.setTree([{ ...first, disabled: true }, second]);
  expect(document.activeElement?.className).toBe("culmen-live-view__tree");
  view.setTree(field(""));
  expect(document.activeElement).toBe(node("a"));
});

test.each(["a", "b", "c", "o"])("moves focus from %s to the button with control", async (id) => {
  const view = mount([
    ...field(""),
    { id: "c", role: "checkbox", name: "Express" },
    { id: "o", role: "combobox", name: "Size", value: "S", options: ["S", "M"] },
  ]);
  node(id).focus();
  view.setControl("agent");
  await expect.poll(() => document.activeElement?.textContent).toBe("Take over");
});

test("keeps a password that the tree says nothing about, until it is emptied", async () => {
  const view = mount(secret());
  node("p").focus();
  await userEvent.keyboard("hun");
  await new Promise((done) => setTimeout(done, 1200));
  await userEvent.keyboard("ter");
  expect(sent(view).at(-1)).toEqual({ type: "change", id: "p", value: "hunter" });
  view.setTree(secret(""));
  await expect.poll(() => node("p").value, { timeout: 3000 }).toBe("");
});

test("a held Enter acts once", () => {
  const view = mount(field(""));
  expect(hold("a")).toBe(false);
  expect(hold("b")).toBe(false);
  expect(sent(view)).toEqual([]);
});

test("puts the old choice of a radio group back when the page refuses the new one", async () => {
  const group = ["r1", "r2"].map((id, index): ScreenNode => ({
    id,
    box: { x: 0, y: index * 0.2, width: 0.1, height: 0.1 },
    role: "radio",
    name: id,
    checked: id === "r1",
  }));
  mount(group);
  await userEvent.click(node("r2"));
  expect(node("r2").checked).toBe(true);
  await expect.poll(() => node("r1").checked, { timeout: 3000 }).toBe(true);
});

test("the controls stay on the picture when one below it takes focus", () => {
  mount([
    { id: "a", role: "button", children: [{ id: "n", role: "text", name: "Send" }], box: at(0.1) },
    { id: "z", role: "button", name: "Below", box: at(1.5) },
  ]);
  const { top } = node("a").getBoundingClientRect();
  node("z").focus();
  expect(document.activeElement).toBe(node("z"));
  expect(node("a").getBoundingClientRect().top).toBe(top);
  expect(node("a").textContent).toBe("Send");
});

const alert = (name: string): ScreenNode => ({ id: "e", role: "alert", name });

test("reads a new dialog and a changed alert, and not the page it starts with", async () => {
  const { setTree } = mount([alert("Offline")], "agent");
  setTree([alert("Saved"), { id: "d", role: "dialog", name: "Rate us" }]);
  setTree([alert("Saved"), { id: "d", role: "dialog", name: "Rate us" }]);
  await expect
    .poll(
      () =>
        sharedAnnouncer()
          .history()
          .map(({ text }) => text),
      { timeout: 5000 },
    )
    .toEqual(["Saved", "Rate us"]);
});

test("leaves a dialog that takes focus to the screen reader", async () => {
  const view = mount(field(""));
  view.setFocused("a");
  node("a").focus();
  view.setFocused("yes");
  view.setTree([
    ...field(""),
    {
      id: "d",
      role: "dialog",
      name: "Send it?",
      children: [{ id: "yes", role: "button", name: "Yes" }],
    },
    alert("Offline"),
  ]);
  expect(document.activeElement).toBe(node("yes"));
  expect(node("e").getAttribute("role")).toBe("status");
  await expect
    .poll(() => sharedAnnouncer().history().at(-1)?.text, { timeout: 3000 })
    .toBe("Offline");
  expect(
    sharedAnnouncer()
      .history()
      .map(({ text }) => text),
  ).not.toContain("Send it?");
});

const countNodes = async () =>
  server.browser === "chromium" ? (await commands.countDOM()).nodes : 0;

test("mirrors a form, a table and a dialog with little cost at two updates a second", async () => {
  document.body.classList.add("culmen");
  const before = await countNodes();
  const page = createRemotePage();
  const Order = () => {
    const { tree, focused } = useSyncExternalStore(page.subscribe, page.view);
    return (
      <LiveView
        title="Browser"
        control="person"
        tree={tree}
        focused={focused}
        onScreenInput={page.send}
      >
        <RemotePicture tree={tree} />
      </LiveView>
    );
  };
  dispose = mountElement(<Order />, document.body);
  flushSync(() => node("send").click());
  const { violations } = await axe.run(document.body);
  expect(violations.map(({ id }) => id)).toEqual([]);
  const kept = node("part");
  page.run(true);
  await expect.poll(() => node("stock-0-1").textContent, { timeout: 3000 }).not.toBe("400");
  page.run(false);
  expect(node("part")).toBe(kept);
  const layer = document.querySelector(".culmen-live-view__tree")!;
  const count = document.createTreeWalker(layer, NodeFilter.SHOW_ALL);
  let mirrored = 1;
  while (count.nextNode()) mirrored += 1;
  expect(mirrored).toBeLessThan(screenNodes(page.view().tree).length * 4);
  expect((await countNodes()) - before).toBeLessThan(1500);
});

const row = (y: number) => ({ x: 0, y, width: 1, height: 0.01 });

const treeOf = (changed: string): ScreenNode[] => [
  {
    id: "table",
    role: "table",
    box: row(-1),
    children: Array.from({ length: 200 }, (_, index) => ({
      id: `${index}`,
      role: index % 2 ? ("text" as const) : ("button" as const),
      name: index === 7 ? changed : `Row ${index}`,
      box: row(index),
    })),
  },
];

test("draws only the node that changed, and nothing for an equal tree", () => {
  const drawn = vi.mocked(screen.screenPlace);
  const { dispose: stop, set } = mountWith(
    "Row 7",
    (changed) => (
      <LiveView title="Browser" control="person" tree={treeOf(changed)} onScreenInput={() => {}} />
    ),
    document.body,
  );
  dispose = stop;
  const rows = () => drawn.mock.calls.map(([place]) => place!.y);
  expect(new Set(rows()).size).toBe(201);
  drawn.mockClear();
  set("Row 7");
  expect(rows()).toEqual([]);
  set("Changed");
  expect(node("7").textContent).toBe("Changed");
  expect(rows()).toEqual([-1, 7]);
});
