import "@culmen/css/handoff.css";
import { describeHandoff } from "@culmen/conformance/handoff";
import type { HandoffStatus } from "@culmen/core";
import { flushSync } from "react-dom";
import { expect, test, vi } from "vitest";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Handoff } from "./handoff.tsx";

describeHandoff(({ class: className, ...props }, container) =>
  mount(
    <Handoff
      title="Sign in to the supplier portal"
      from="Order agent"
      description="The portal asks for a code from your phone."
      {...props}
      className={className}
    />,
    container,
  ),
);

test("moves focus to the status, and shows no draft, when the app ends it", async () => {
  const { dispose, set } = mountWith<HandoffStatus>(
    "running",
    (status) => <Handoff title="Sign in" from="Order agent" status={status} />,
    document.body,
  );
  const field = document.querySelector("textarea")!;
  field.focus();
  field.setRangeText("half a dra");
  flushSync(() => field.dispatchEvent(new InputEvent("input", { bubbles: true })));
  set("done");
  await expect
    .poll(() => document.activeElement)
    .toBe(document.querySelector(".culmen-handoff__status"));
  expect(document.querySelector(".culmen-handoff__note")).toBeNull();
  dispose();
});

const press = (detail: number) =>
  flushSync(() =>
    document
      .querySelector(".culmen-handoff__primary")!
      .dispatchEvent(new MouseEvent("click", { bubbles: true, detail })),
  );

test("takes a double click as one press", () => {
  const onStatusChange = vi.fn();
  const dispose = mount(
    <Handoff title="Sign in" from="Order agent" onStatusChange={onStatusChange} />,
    document.body,
  );
  press(1);
  press(2);
  expect(onStatusChange.mock.calls.map(([status]) => status)).toEqual(["running"]);
  dispose();
});
