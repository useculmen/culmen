import "@culmen/css/message-versions.css";
import {
  describeMessageVersions,
  messageVersionsFixture,
} from "@culmen/conformance/message-versions";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { MessageVersions } from "./message-versions.tsx";

describeMessageVersions(({ class: className, ...props }, container) =>
  mount(
    <MessageVersions {...messageVersionsFixture} {...props} className={className} />,
    container,
  ),
);

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

const buttons = () => [...document.querySelectorAll<HTMLButtonElement>("button")];

const status = () => document.querySelector('[role="status"]')!.textContent;

test("steps on its own from defaultValue and stops at each end without losing focus", async () => {
  const onValueChange = vi.fn();
  dispose = mount(
    <MessageVersions defaultValue={2} total={3} onValueChange={onValueChange} />,
    document.body,
  );
  const [previous, next] = buttons();
  await userEvent.click(next!);
  expect(onValueChange).toHaveBeenLastCalledWith(3, expect.anything());
  expect(status()).toBe("Version 3 of 3");
  expect(next!.getAttribute("aria-disabled")).toBe("true");
  expect(document.activeElement).toBe(next);
  next!.click();
  expect(onValueChange).toHaveBeenCalledTimes(1);
  await userEvent.click(previous!);
  await userEvent.click(previous!);
  expect(onValueChange).toHaveBeenLastCalledWith(1, expect.anything());
  expect(previous!.getAttribute("aria-disabled")).toBe("true");
});

test("shows the value it is given and leaves the change to its owner", async () => {
  const onValueChange = vi.fn();
  const changing = mountWith(
    1,
    (value) => <MessageVersions value={value} total={3} onValueChange={onValueChange} />,
    document.body,
  );
  dispose = changing.dispose;
  await userEvent.click(buttons()[1]!);
  expect(onValueChange).toHaveBeenLastCalledWith(2, expect.anything());
  expect(status()).toBe("Version 1 of 3");
  changing.set(3);
  expect(status()).toBe("Version 3 of 3");
});
