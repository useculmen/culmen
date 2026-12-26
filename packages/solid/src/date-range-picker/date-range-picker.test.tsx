import "@culmen/css/button.css";
import "@culmen/css/field.css";
import "@culmen/css/calendar.css";
import "@culmen/css/date-range-picker.css";
import { describeDateRangePicker } from "@culmen/conformance/date-range-picker";
import axe from "axe-core";
import { animationsDone } from "@culmen/conformance/overlay";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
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
        months={props.months ?? 1}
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

const texts = () => [...document.querySelectorAll("input")].map(({ value }) => value);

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

test("fills a preset, jumps by month and year, and clears", async () => {
  const onValueChange = vi.fn();
  dispose = render(
    () => (
      <DateRangePicker
        label="Period"
        locale="en-US"
        today="2026-10-09"
        months={1}
        monthMenus
        clearable
        presets={[{ label: "Last 7 days", value: ["2026-10-03", "2026-10-09"] }]}
        onValueChange={onValueChange}
      />
    ),
    document.body,
  );
  flush();
  const trigger = document.querySelector(".culmen-date-picker__trigger")!;
  await userEvent.click(trigger);
  await userEvent.click(page.getByRole("button", { name: "Last 7 days" }));
  expect(onValueChange.mock.lastCall![0]).toEqual(["2026-10-03", "2026-10-09"]);
  expect(texts()).toEqual(["10/03/2026", "10/09/2026"]);
  await userEvent.click(trigger);
  const [month, year] = document.querySelectorAll("select");
  await userEvent.selectOptions(month!, "February");
  await userEvent.selectOptions(year!, "2024");
  await expect.poll(heading).toContain("February 2024");
  await animationsDone();
  const { violations } = await axe.run(".culmen-date-picker__content");
  expect(violations.map(({ id }) => id)).toEqual([]);
  await userEvent.keyboard("{Escape}");
  await userEvent.click(page.getByRole("button", { name: "Clear" }));
  expect(onValueChange.mock.lastCall![0]).toBe(null);
  expect(texts()).toEqual(["", ""]);
});
