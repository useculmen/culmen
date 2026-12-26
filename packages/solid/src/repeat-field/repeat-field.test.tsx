import "@culmen/css/repeat-field.css";
import { describeRepeatField } from "@culmen/conformance/repeat-field";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { RepeatField } from "./repeat-field.tsx";

describeRepeatField((props, container) => {
  const dispose = render(() => <RepeatField {...props} />, container);
  flush();
  return dispose;
});

const summary = () => document.querySelector("output")!.textContent;

test("follows the start when it changes, and keeps a rule that names its day", async () => {
  const onValueChange = vi.fn();
  const [given, setGiven] = createSignal({ start: "2027-03-09", value: "FREQ=WEEKLY" });
  onTestFinished(
    render(
      () => (
        <RepeatField label="Repeats" locale="en-US" onValueChange={onValueChange} {...given()} />
      ),
      document.body,
    ),
  );
  flush();
  expect(summary()).toBe("Every week on Tuesday");
  setGiven({ start: "2027-03-12", value: "FREQ=WEEKLY" });
  flush();
  expect(summary()).toBe("Every week on Friday");
  setGiven({ start: "2027-03-12", value: "FREQ=WEEKLY;BYDAY=TU" });
  flush();
  expect(summary()).toBe("Every week on Tuesday");
  expect(onValueChange).not.toHaveBeenCalled();
  await userEvent.click(document.querySelectorAll(".culmen-toggle")[4]!);
  expect(onValueChange.mock.lastCall![0]).toBe("FREQ=WEEKLY;BYDAY=TU,FR");
});

test("gives the select to a ref", () => {
  let given: HTMLSelectElement | null = null;
  const attach = (element: HTMLSelectElement | null) => {
    if (element) given = element;
  };
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(() => <RepeatField label="Repeats" ref={attach} />, host);
  flush();
  expect(given).toBe(host.querySelector("select"));
  dispose();
  host.remove();
});
