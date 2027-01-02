import "@culmen/css/handoff.css";
import { describeHandoff } from "@culmen/conformance/handoff";
import { render } from "@solidjs/web";
import type { HandoffStatus } from "@culmen/core";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vitest";
import { Handoff } from "./handoff.tsx";

describeHandoff((props, container) => {
  const dispose = render(
    () => (
      <Handoff
        title="Sign in to the supplier portal"
        from="Order agent"
        description="The portal asks for a code from your phone."
        {...props}
      />
    ),
    container,
  );
  flush();
  return dispose;
});

test("moves focus to the status, and shows no draft, when the app ends it", async () => {
  const [status, setStatus] = createSignal<HandoffStatus>("running");
  const dispose = render(
    () => <Handoff title="Sign in" from="Order agent" status={status()} />,
    document.body,
  );
  flush();
  const field = document.querySelector("textarea")!;
  field.focus();
  field.value = "half a dra";
  field.dispatchEvent(new InputEvent("input", { bubbles: true }));
  flush();
  setStatus("done");
  flush();
  await expect
    .poll(() => document.activeElement)
    .toBe(document.querySelector(".culmen-handoff__status"));
  expect(document.querySelector(".culmen-handoff__note")).toBeNull();
  dispose();
});
