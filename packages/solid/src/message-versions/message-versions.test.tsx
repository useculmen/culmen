import "@culmen/css/message-versions.css";
import {
  messageVersionsFixture,
  describeMessageVersions,
} from "@culmen/conformance/message-versions";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { MessageVersions } from "./message-versions.tsx";

describeMessageVersions((props, container) => {
  const dispose = render(
    () => <MessageVersions {...messageVersionsFixture} {...props} />,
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

const buttons = () => [...document.querySelectorAll<HTMLButtonElement>("button")];

const status = () => document.querySelector('[role="status"]')!.textContent;

test("steps on its own from defaultValue and stops at each end without losing focus", () => {
  const onValueChange = vi.fn();
  dispose = render(
    () => <MessageVersions defaultValue={2} total={3} onValueChange={onValueChange} />,
    document.body,
  );
  flush();
  const [previous, next] = buttons();
  next!.focus();
  next!.click();
  flush();
  expect(onValueChange).toHaveBeenLastCalledWith(3, expect.anything());
  expect(status()).toBe("Version 3 of 3");
  expect(next!.getAttribute("aria-disabled")).toBe("true");
  expect(document.activeElement).toBe(next);
  next!.click();
  expect(onValueChange).toHaveBeenCalledTimes(1);
  previous!.click();
  flush();
  previous!.click();
  flush();
  expect(onValueChange).toHaveBeenLastCalledWith(1, expect.anything());
  expect(previous!.getAttribute("aria-disabled")).toBe("true");
});

test("shows the value it is given and leaves the change to its owner", () => {
  const [value, setValue] = createSignal(1);
  const onValueChange = vi.fn();
  dispose = render(
    () => <MessageVersions value={value()} total={3} onValueChange={onValueChange} />,
    document.body,
  );
  flush();
  buttons()[1]!.click();
  flush();
  expect(onValueChange).toHaveBeenLastCalledWith(2, expect.anything());
  expect(status()).toBe("Version 1 of 3");
  setValue(3);
  flush();
  expect(status()).toBe("Version 3 of 3");
});
