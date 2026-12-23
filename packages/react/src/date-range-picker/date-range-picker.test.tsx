import "@culmen/css/button.css";
import "@culmen/css/field.css";
import "@culmen/css/calendar.css";
import "@culmen/css/date-range-picker.css";
import { describeDateRangePicker } from "@culmen/conformance/date-range-picker";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount as show } from "../story-support/mount.tsx";
import { DateRangePicker } from "./date-range-picker.tsx";

describeDateRangePicker(({ class: className, ...props }, container) =>
  show(
    <DateRangePicker
      {...props}
      className={className}
      locale="en-US"
      today="2026-10-09"
      defaultMonth="2026-10"
      weekStartsOn={0}
      months={1}
    />,
    container,
  ),
);

let dispose = () => {};

afterEach(() => {
  dispose();
  document.body.replaceChildren();
});

const heading = () => document.querySelector(".culmen-calendar__heading")?.textContent;

test("forwards open, month and their callbacks to the popup", async () => {
  const onOpenChange = vi.fn();
  const onMonthChange = vi.fn();
  dispose = show(
    <DateRangePicker
      label="Stay"
      locale="en-US"
      today="2026-10-09"
      months={1}
      open
      onOpenChange={onOpenChange}
      month="2026-11"
      onMonthChange={onMonthChange}
    />,
    document.body,
  );
  await expect.poll(heading).toContain("November 2026");
  await userEvent.click(document.querySelector(".culmen-calendar__next")!);
  await expect.poll(() => onMonthChange.mock.calls.at(-1)?.[0]).toBe("2026-12");
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => onOpenChange.mock.calls.at(-1)?.[0]).toBe(false);
});
