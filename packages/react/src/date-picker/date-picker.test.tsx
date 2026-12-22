import "@culmen/css/button.css";
import "@culmen/css/field.css";
import "@culmen/css/calendar.css";
import "@culmen/css/date-picker.css";
import { describeDatePicker } from "@culmen/conformance/date-picker";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount as show } from "../story-support/mount.tsx";
import { DatePicker } from "./date-picker.tsx";

describeDatePicker(({ class: className, ...props }, container) =>
  show(
    <DatePicker
      {...props}
      className={className}
      locale="en-US"
      today="2026-10-09"
      defaultMonth="2026-10"
      weekStartsOn={0}
    />,
    container,
  ),
);

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

const mount = (props: Partial<Parameters<typeof DatePicker>[0]>) => {
  dispose = show(
    <DatePicker
      label="Due date"
      locale="en-US"
      today="2026-10-09"
      defaultMonth="2026-10"
      weekStartsOn={0}
      {...props}
    />,
    document.body,
  );
};

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"][data-open]');
const heading = () => document.querySelector(".culmen-calendar__heading")!.textContent;

test("shows the popup while open is true and reports dismissal through onOpenChange", async () => {
  const onOpenChange = vi.fn();
  mount({ open: true, onOpenChange });
  await expect.poll(dialog).not.toBeNull();
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => onOpenChange.mock.calls.at(-1)?.[0]).toBe(false);
  expect(dialog()).not.toBeNull();
});

test("shows the controlled month and reports the next month through onMonthChange", async () => {
  const onMonthChange = vi.fn();
  mount({ open: true, month: "2026-11", onMonthChange });
  await expect.poll(heading).toContain("November 2026");
  await userEvent.click(document.querySelector(".culmen-calendar__next")!);
  await expect.poll(() => onMonthChange.mock.calls.at(-1)?.[0]).toBe("2026-12");
  expect(heading()).toContain("November 2026");
});
