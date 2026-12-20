import "@culmen/css/button.css";
import "@culmen/css/field.css";
import "@culmen/css/calendar.css";
import "@culmen/css/date-range-picker.css";
import { describeDateRangePicker } from "@culmen/conformance/date-range-picker";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { DateRangePicker } from "./date-range-picker.tsx";

describeDateRangePicker((props, container) => {
  const dispose = render(
    () => (
      <DateRangePicker
        {...props}
        locale="en-US"
        today="2026-10-09"
        defaultMonth="2026-10"
        weekStartsOn={0}
        months={1}
      />
    ),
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

const heading = () => document.querySelector(".culmen-calendar__heading")?.textContent;

test("forwards open, month and their callbacks to the popup", async () => {
  const onOpenChange = vi.fn();
  const onMonthChange = vi.fn();
  dispose = render(
    () => (
      <DateRangePicker
        label="Stay"
        locale="en-US"
        today="2026-10-09"
        months={1}
        open
        onOpenChange={onOpenChange}
        month="2026-11"
        onMonthChange={onMonthChange}
      />
    ),
    document.body,
  );
  flush();
  await expect.poll(heading).toContain("November 2026");
  await userEvent.click(document.querySelector(".culmen-calendar__next")!);
  await expect.poll(() => onMonthChange.mock.calls.at(-1)?.[0]).toBe("2026-12");
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => onOpenChange.mock.calls.at(-1)?.[0]).toBe(false);
});
