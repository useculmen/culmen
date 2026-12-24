import "@culmen/css/tool-call.css";
import { describeToolCall } from "@culmen/conformance/tool-call";
import { expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { ToolCall } from "./tool-call.tsx";

describeToolCall(({ class: className, ...props }, container) =>
  mount(<ToolCall {...props} className={className} />, container),
);

const details = () => document.querySelector("details")!;
const press = () => userEvent.click(document.querySelector("summary")!);

test("wires open, defaultOpen, onOpenChange and onToggle to the details element", async () => {
  const onOpenChange = vi.fn();
  const onToggle = vi.fn();
  const view = mountWith<boolean | undefined>(
    undefined,
    (open) => (
      <ToolCall
        tool="search"
        status="done"
        defaultOpen
        open={open}
        onOpenChange={onOpenChange}
        onToggle={onToggle}
      >
        Result
      </ToolCall>
    ),
    document.body,
  );
  expect(details().open).toBe(true);
  await press();
  await expect.poll(() => details().open).toBe(false);
  expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
  expect(onToggle).toHaveBeenCalled();
  view.set(true);
  await press();
  await expect.poll(() => onOpenChange.mock.calls.length).toBe(2);
  expect(details().open).toBe(true);
  view.dispose();
});
