import "@culmen/css/repeat-field.css";
import { describeRepeatField } from "@culmen/conformance/repeat-field";
import { StrictMode } from "react";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { RepeatField } from "./repeat-field.tsx";

describeRepeatField(({ class: className, ...props }, container) =>
  mount(
    <StrictMode>
      <RepeatField {...props} className={className} />
    </StrictMode>,
    container,
  ),
);

test("follows the start when it changes, and keeps a rule that names its day", async () => {
  const onValueChange = vi.fn();
  const host = document.body.appendChild(document.createElement("div"));
  const { dispose, set } = mountWith(
    { start: "2027-03-09", value: "FREQ=WEEKLY" },
    (given) => (
      <RepeatField label="Repeats" locale="en-US" onValueChange={onValueChange} {...given} />
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const summary = () => host.querySelector("output")!.textContent;
  expect(summary()).toBe("Every week on Tuesday");
  set({ start: "2027-03-12", value: "FREQ=WEEKLY" });
  expect(summary()).toBe("Every week on Friday");
  set({ start: "2027-03-12", value: "FREQ=WEEKLY;BYDAY=TU" });
  expect(summary()).toBe("Every week on Tuesday");
  expect(onValueChange).not.toHaveBeenCalled();
  await userEvent.click(host.querySelectorAll(".culmen-toggle")[4]!);
  expect(onValueChange.mock.lastCall![0]).toBe("FREQ=WEEKLY;BYDAY=TU,FR");
});

test("gives the select to a ref", () => {
  let given: HTMLSelectElement | null = null;
  const attach = (element: HTMLSelectElement | null) => {
    if (element) given = element;
  };
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = mount(<RepeatField label="Repeats" ref={attach} />, host);
  expect(given).toBe(host.querySelector("select"));
  dispose();
  host.remove();
});
