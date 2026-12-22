import "@culmen/css/reasoning.css";
import { describeReasoning } from "@culmen/conformance/reasoning";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { Reasoning } from "./reasoning.tsx";

describeReasoning((props, container) => {
  const dispose = render(() => <Reasoning {...props} />, container);
  flush();
  return dispose;
});

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

test("wires defaultOpen and onOpenChange to the details element", async () => {
  const onOpenChange = vi.fn();
  dispose = render(
    () => (
      <Reasoning defaultOpen onOpenChange={onOpenChange}>
        Thinking
      </Reasoning>
    ),
    document.body,
  );
  flush();
  const details = document.querySelector("details")!;
  expect(details.open).toBe(true);
  await userEvent.click(document.querySelector("summary")!);
  await expect.poll(() => onOpenChange.mock.calls.length).toBe(1);
  expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
});
