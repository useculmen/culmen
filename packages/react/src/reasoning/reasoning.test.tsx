import "@culmen/css/reasoning.css";
import { describeReasoning } from "@culmen/conformance/reasoning";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

import { mount } from "../story-support/mount.tsx";
import { Reasoning } from "./reasoning.tsx";

describeReasoning(({ class: className, ...props }, container) =>
  mount(<Reasoning {...props} className={className} />, container),
);

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

test("wires defaultOpen and onOpenChange to the details element", async () => {
  const onOpenChange = vi.fn();
  dispose = mount(
    <Reasoning defaultOpen onOpenChange={onOpenChange}>
      Thinking
    </Reasoning>,
    document.body,
  );
  const details = document.querySelector("details")!;
  expect(details.open).toBe(true);
  await userEvent.click(document.querySelector("summary")!);
  await expect.poll(() => onOpenChange.mock.calls.length).toBe(1);
  expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything());
});
