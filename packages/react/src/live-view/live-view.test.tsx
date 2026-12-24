import "@culmen/css/live-view.css";
import { describeLiveView } from "@culmen/conformance/live-view";
import type { LiveViewControl, LiveViewStatus, ScreenNode } from "@culmen/core";
import { Activity, StrictMode, type ReactNode } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { LocaleProvider } from "../locale/locale.tsx";
import { mount as mountElement, mountWith } from "../story-support/mount.tsx";
import { LiveView } from "./live-view.tsx";
import type { LiveViewProps } from "./types.ts";

describeLiveView(({ class: className, ...props }, container) =>
  mountElement(
    <LiveView
      title="Browser"
      address="portal.example.com/orders"
      activity="Filling in the order form"
      pointer={{ x: 0, y: 0 }}
      {...props}
      className={className}
    >
      <img alt="The order form" />
    </LiveView>,
    container,
  ),
);

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

const part = (name: string) => document.querySelector<HTMLElement>(`.culmen-live-view__${name}`)!;

const show = <T,>(first: T, view: (given: T) => ReactNode) => {
  const mounted = mountWith(first, view, document.body);
  dispose = mounted.dispose;
  return mounted.set;
};

const mount = (children: ReactNode = <input aria-label="Code" />) => {
  let given: { control: LiveViewControl; status: LiveViewStatus } = {
    control: "person",
    status: "running",
  };
  const set = show(given, (state) => (
    <StrictMode>
      <LiveView title="Browser" {...state}>
        {children}
      </LiveView>
    </StrictMode>
  ));
  return (change: Partial<typeof given>) => {
    given = { ...given, ...change };
    set(given);
  };
};

test("moves focus out of the screen when the agent gets control back", async () => {
  const set = mount();
  const field = document.querySelector("input")!;
  field.focus();
  set({ control: "agent" });
  await expect.poll(() => document.activeElement).toBe(part("control"));
  expect(document.querySelector("input")).toBe(field);
});

test("moves focus to the status when the session ends under it", async () => {
  const set = mount();
  part("control").focus();
  set({ status: "done" });
  await expect.poll(() => document.activeElement).toBe(part("status"));
});

test("leaves focus alone when it is elsewhere", async () => {
  const other = document.body.appendChild(document.createElement("button"));
  const set = mount();
  part("control").focus();
  other.focus();
  set({ control: "agent" });
  set({ status: "done" });
  await new Promise((resolve) => setTimeout(resolve));
  expect(document.activeElement).toBe(other);
});

test("takes the keyboard from a frame when the agent gets control back", async () => {
  const set = mount(<iframe title="Order form" sandbox="allow-same-origin" srcDoc="<input>" />);
  const frame = document.querySelector("iframe")!;
  await expect.poll(() => frame.contentDocument?.querySelector("input")).toBeTruthy();
  frame.contentDocument!.querySelector("input")!.focus();
  await expect.poll(() => document.activeElement).toBe(frame);
  set({ control: "agent" });
  await expect.poll(() => document.activeElement).toBe(part("control"));
});

test("does not give control back to the person after a session that failed", () => {
  const set = show<LiveViewStatus>("running", (status) => (
    <LiveView title="Browser" defaultControl="person" status={status} />
  ));
  set("failed");
  set("running");
  expect(document.querySelector<HTMLElement>(".culmen-live-view")!.dataset["control"]).toBe(
    "agent",
  );
});

test("keeps control where it is when the app refuses, and calls the app's own handlers", async () => {
  const ref = vi.fn(() => () => {});
  const onFocus = vi.fn();
  const onControlChange = vi.fn<NonNullable<LiveViewProps["onControlChange"]>>((_, details) =>
    details.cancel(),
  );
  show(null, () => (
    <LiveView title="Browser" {...{ ref, onFocus, onControlChange }} data-testid="view" />
  ));
  await userEvent.click(part("control"));
  expect(onControlChange).toHaveBeenCalledOnce();
  expect(onFocus).toHaveBeenCalled();
  expect(ref).toHaveBeenCalledExactlyOnceWith(document.querySelector("[data-testid=view]"));
  expect(part("control").textContent).toBe("Take over");
});

test("keeps working after it was hidden", async () => {
  const set = show<"visible" | "hidden">("visible", (mode) => (
    <Activity mode={mode}>
      <LiveView title="Browser">
        <input aria-label="Code" />
      </LiveView>
    </Activity>
  ));
  set("hidden");
  set("visible");
  await userEvent.click(part("control"));
  document.querySelector("input")!.focus();
  part("control").click();
  await expect.poll(() => document.activeElement).toBe(part("control"));
});

const Frame = ({ at }: { at: number }) => <img alt={`Frame ${at}`} />;

const textNode = (name: string): ScreenNode[] => [{ id: "t", role: "text", name }];

test("does not draw the controls again for the pointer, a frame or the tree", () => {
  let drawn = 0;
  const label = {
    get other() {
      drawn += 1;
      return "Take over";
    },
  };
  const messages = { "liveView.takeOver": label as unknown as string };
  let given = { pointer: { x: 0, y: 0 }, frame: 0, name: "One" };
  const set = show(given, ({ pointer, frame, name }) => (
    <LocaleProvider messages={messages}>
      <LiveView
        title="Browser"
        pointer={pointer}
        tree={textNode(name)}
        onControlChange={() => {}}
        onScreenInput={() => {}}
      >
        <Frame at={frame} />
      </LiveView>
    </LocaleProvider>
  ));
  const change = (next: Partial<typeof given>) => set((given = { ...given, ...next }));
  expect(drawn).toBeGreaterThan(0);
  drawn = 0;
  for (let step = 1; step <= 20; step += 1) {
    change({ pointer: { x: step / 20, y: 0.5 } });
    change({ frame: step });
  }
  change({ name: "Two" });
  expect(part("pointer").style.getPropertyValue("--culmen-live-view-x")).toBe("1");
  expect(document.querySelector("img")!.alt).toBe("Frame 20");
  expect(document.querySelector("[data-screen-id=t]")!.textContent).toBe("Two");
  expect(drawn).toBe(0);
});

test("moves focus to the status when the session ends with the person in the screen", async () => {
  const tree: ScreenNode[] = [{ id: "city", role: "textbox", name: "City" }];
  const set = show<LiveViewStatus>("running", (status) => (
    <LiveView title="Browser" control="person" status={status} tree={tree} />
  ));
  document.querySelector<HTMLElement>("[data-screen-id=city]")!.focus();
  set("done");
  await expect.poll(() => document.activeElement).toBe(part("status"));
});
