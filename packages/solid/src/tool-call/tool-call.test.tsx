import "@culmen/css/tool-call.css";
import { describeToolCall } from "@culmen/conformance/tool-call";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { ToolCall } from "./tool-call.tsx";

describeToolCall((props, container) => {
  const dispose = render(() => <ToolCall {...props} />, container);
  flush();
  return dispose;
});

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

const details = () => document.querySelector("details")!;
const summary = () => document.querySelector("summary")!;

test("defaultOpen sets only the initial state and reports nothing", async () => {
  const onOpenChange = vi.fn();
  dispose = render(
    () => (
      <ToolCall tool="search" state="succeeded" defaultOpen onOpenChange={onOpenChange}>
        Result
      </ToolCall>
    ),
    document.body,
  );
  flush();
  expect(details().open).toBe(true);
  await userEvent.click(summary());
  await expect.poll(() => details().open).toBe(false);
  expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false, expect.anything());
});

test("reports a user toggle through onOpenChange and still runs onToggle", async () => {
  const onOpenChange = vi.fn();
  const onToggle = vi.fn();
  dispose = render(
    () => (
      <ToolCall tool="search" state="succeeded" onOpenChange={onOpenChange} onToggle={onToggle}>
        Result
      </ToolCall>
    ),
    document.body,
  );
  flush();
  await userEvent.click(summary());
  await expect.poll(() => onOpenChange.mock.calls.length).toBe(1);
  expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
  expect(onToggle).toHaveBeenCalledOnce();
  expect(details().open).toBe(true);
});

test("a controlled open returns to the prop after a toggle until the prop changes", async () => {
  const onOpenChange = vi.fn();
  const [open, setOpen] = createSignal(false);
  dispose = render(
    () => (
      <ToolCall tool="search" state="succeeded" open={open()} onOpenChange={onOpenChange}>
        Result
      </ToolCall>
    ),
    document.body,
  );
  flush();
  await userEvent.click(summary());
  await expect.poll(() => onOpenChange.mock.calls.length).toBe(1);
  expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
  expect(details().open).toBe(false);
  const opened = vi.fn();
  details().addEventListener("toggle", (event) => {
    if ((event as ToggleEvent).newState === "open") opened();
  });
  setOpen(true);
  flush();
  await expect.poll(() => opened.mock.calls.length).toBe(1);
  expect(details().open).toBe(true);
  expect(onOpenChange).toHaveBeenCalledOnce();
});
