import "@culmen/css/live-view.css";
import { describeLiveView } from "@culmen/conformance/live-view";
import type { LiveViewControl, LiveViewStatus, ScreenNode } from "@culmen/core";
import { render } from "@solidjs/web";
import { createSignal, createStore, flush } from "solid-js";
import { afterEach, expect, test } from "vitest";
import { LiveView } from "./live-view.tsx";

describeLiveView((props, container) => {
  const dispose = render(
    () => (
      <LiveView
        title="Browser"
        address="portal.example.com/orders"
        activity="Filling in the order form"
        pointer={{ x: 0, y: 0 }}
        {...props}
      >
        <img alt="The order form" />
      </LiveView>
    ),
    container,
  );
  flush();
  return dispose;
});

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

const part = (name: string) => document.querySelector<HTMLElement>(`.culmen-live-view__${name}`)!;

const nodeOf = (id: string) => document.querySelector<HTMLElement>(`[data-screen-id="${id}"]`)!;

const mount = () => {
  const [control, setControl] = createSignal<LiveViewControl>("person");
  const [status, setStatus] = createSignal<LiveViewStatus>("running");
  dispose = render(
    () => (
      <LiveView title="Browser" control={control()} status={status()}>
        <input aria-label="Code" />
      </LiveView>
    ),
    document.body,
  );
  flush();
  return { setControl, setStatus };
};

test("moves focus out of the screen when the agent gets control back", async () => {
  const { setControl } = mount();
  const field = document.querySelector("input")!;
  field.focus();
  setControl("agent");
  flush();
  await expect.poll(() => document.activeElement).toBe(part("control"));
  expect(document.querySelector("input")).toBe(field);
});

test("moves focus to the status when the session ends under it", async () => {
  const { setStatus } = mount();
  part("control").focus();
  setStatus("done");
  flush();
  await expect.poll(() => document.activeElement).toBe(part("status"));
});

test("leaves focus alone when it is elsewhere", async () => {
  const other = document.body.appendChild(document.createElement("button"));
  const { setStatus, setControl } = mount();
  part("control").focus();
  other.focus();
  setControl("agent");
  flush();
  setStatus("done");
  flush();
  await new Promise((resolve) => setTimeout(resolve));
  expect(document.activeElement).toBe(other);
});

test("takes the keyboard from a frame when the agent gets control back", async () => {
  const [control, setControl] = createSignal<LiveViewControl>("person");
  dispose = render(
    () => (
      <LiveView title="Browser" control={control()}>
        <iframe title="Order form" srcdoc="<input>" />
      </LiveView>
    ),
    document.body,
  );
  flush();
  const frame = document.querySelector("iframe")!;
  await expect.poll(() => frame.contentDocument?.querySelector("input")).toBeTruthy();
  frame.contentDocument!.querySelector("input")!.focus();
  await expect.poll(() => document.activeElement).toBe(frame);
  setControl("agent");
  flush();
  await expect.poll(() => document.activeElement).toBe(part("control"));
});

test("does not give control back to the person after a session that failed", () => {
  const [status, setStatus] = createSignal<LiveViewStatus>("running");
  dispose = render(
    () => <LiveView title="Browser" defaultControl="person" status={status()} />,
    document.body,
  );
  flush();
  for (const next of ["failed", "running"] as const) {
    setStatus(next);
    flush();
  }
  expect(document.querySelector<HTMLElement>(".culmen-live-view")!.dataset.control).toBe("agent");
});

test("follows a screen that the app changes in place", async () => {
  const [screen, setScreen] = createStore<{ tree: ScreenNode[] }>({
    tree: [
      { id: "city", role: "textbox", name: "City", value: "Pune" },
      { id: "send", role: "button", name: "Send" },
    ],
  });
  dispose = render(() => <LiveView title="Browser" tree={screen.tree} />, document.body);
  flush();
  setScreen((draft) => {
    draft.tree[0]!.value = "Delhi";
  });
  flush();
  expect((nodeOf("city") as HTMLInputElement).value).toBe("Delhi");
  setScreen((draft) => {
    draft.tree.push({ id: "sure", role: "dialog", name: "Are you sure?" });
  });
  flush();
  expect(nodeOf("send").inert).toBe(true);
  expect(nodeOf("sure").inert).toBe(false);
});

test("moves focus to the status when the session ends with the person in the screen", async () => {
  const [status, setStatus] = createSignal<LiveViewStatus>("running");
  const tree: ScreenNode[] = [{ id: "city", role: "textbox", name: "City" }];
  dispose = render(
    () => <LiveView title="Browser" control="person" status={status()} tree={tree} />,
    document.body,
  );
  flush();
  nodeOf("city").focus();
  setStatus("done");
  flush();
  await expect.poll(() => document.activeElement).toBe(part("status"));
});
