import "@culmen/css/tool-call.css";
import "@culmen/css/tool-call-group.css";
import { groupedCalls } from "@culmen/conformance/samples/tool-call-group";
import { describeToolCallGroup } from "@culmen/conformance/tool-call-group";
import type { GroupedToolCall, ToolCallStatus } from "@culmen/core";
import { flushSync } from "react-dom";
import { afterEach, expect, test, vi } from "vitest";
import { mount, mountWith } from "../story-support/mount.tsx";
import { ToolCall } from "../tool-call/tool-call.tsx";
import { ToolCallGroup } from "./tool-call-group.tsx";
import type { ToolCallGroupProps } from "./types.ts";

const draw = (call: GroupedToolCall) => (
  <ToolCall tool={call.tool} status={call.status}>
    Input
  </ToolCall>
);

describeToolCallGroup(({ class: className, ...props }, container) =>
  mount(
    <ToolCallGroup {...props} className={className}>
      {draw}
    </ToolCallGroup>,
    container,
  ),
);

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

const show = (
  statuses: ToolCallStatus[],
  props: Omit<ToolCallGroupProps, "calls" | "children"> = {},
) => {
  const { dispose: remove, set } = mountWith(
    groupedCalls(...statuses),
    (calls) => (
      <ToolCallGroup {...props} calls={calls}>
        {draw}
      </ToolCallGroup>
    ),
    document.body,
  );
  dispose = remove;
  return (...next: ToolCallStatus[]) => set(groupedCalls(...next));
};

const line = () => document.querySelector<HTMLButtonElement>(".culmen-tool-call-group__line")!;
const tools = () => [...document.querySelectorAll("details")];
const shown = () => tools().map((tool) => tool.checkVisibility());

const press = (element: HTMLElement) => {
  flushSync(() => element.click());
};

test("keeps every call's element while calls join and change", () => {
  const change = show(["running"]);
  const [first] = tools();
  change("done", "running");
  const [, second] = tools();
  change("done", "failed", "done");
  expect(tools().slice(0, 2)).toEqual([first, second]);
  expect(tools()[0]).toBe(first);
  expect(tools()[1]).toBe(second);
  expect(shown()).toEqual([false, false, false]);
});

test("keeps a call in view that a person has open when a second one joins", () => {
  const change = show(["running"]);
  const [first] = tools();
  first!.open = true;
  change("done", "running");
  expect(tools()[0]).toBe(first);
  expect(first!.open).toBe(true);
  expect(shown()).toEqual([true, false]);
  press(line());
  expect(shown()).toEqual([true, true]);
  press(line());
  expect(shown()).toEqual([false, false]);
});

test("keeps the focus in a call when a second one joins, or when it stops waiting", () => {
  const change = show(["running"]);
  const summary = document.querySelector("summary")!;
  summary.focus();
  change("done", "waiting");
  expect(document.activeElement).toBe(summary);
  const waiting = document.querySelectorAll("summary")[1]!;
  waiting.focus();
  change("done", "running");
  expect(document.activeElement).toBe(waiting);
  expect(shown()).toEqual([false, true]);
});

test("stays open while its calls go on", () => {
  const change = show(["done", "running"], { defaultOpen: true });
  tools()[1]!.open = true;
  change("done", "done", "running");
  expect(shown()).toEqual([true, true, true]);
  expect(tools()[1]!.open).toBe(true);
});

test("reports a press, and leaves a controlled line to the app", () => {
  const onOpenChange = vi.fn();
  show(["done", "done"], { open: false, onOpenChange });
  press(line());
  expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(
    true,
    expect.objectContaining({ reason: "trigger-press" }),
  );
  expect(line().getAttribute("aria-expanded")).toBe("false");
});

test("stays as it was when the app cancels the change", () => {
  show(["done", "done"], { onOpenChange: (_, details) => details.cancel() });
  press(line());
  expect(shown()).toEqual([false, false]);
});

test("keeps what a person types in a waiting call while another call changes", () => {
  const { dispose: remove, set } = mountWith(
    groupedCalls("waiting", "preparing"),
    (calls) => (
      <ToolCallGroup calls={calls}>
        {(call) => (call.status === "waiting" ? <input aria-label="Reason" /> : draw(call))}
      </ToolCallGroup>
    ),
    document.body,
  );
  dispose = remove;
  const input = document.querySelector("input")!;
  input.focus();
  input.value = "Only the";
  set(groupedCalls("waiting", "running"));
  expect(document.querySelector("input")).toBe(input);
  expect(document.activeElement).toBe(input);
  set(groupedCalls("running", "running"));
  expect(document.querySelector("input")).toBeNull();
});

test("keeps a call in view after a person answers it, until the next change", () => {
  const { dispose: remove, set } = mountWith(
    groupedCalls("done", "waiting"),
    (calls) => (
      <ToolCallGroup calls={calls}>
        {(call) => (call.status === "waiting" ? <button>Allow</button> : draw(call))}
      </ToolCallGroup>
    ),
    document.body,
  );
  dispose = remove;
  document.querySelector<HTMLButtonElement>(".culmen-tool-call-group__call button")!.focus();
  set(groupedCalls("done", "running"));
  expect(shown()).toEqual([false, true]);
  set(groupedCalls("done", "done"));
  expect(shown()).toEqual([false, false]);
});
