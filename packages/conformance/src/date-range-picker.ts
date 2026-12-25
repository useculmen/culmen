import spec from "@culmen/core/specs/date-range-picker";
import type { SpecProps } from "@culmen/core";
import axe from "axe-core";
import { describeField, uiSdkContract, type FieldContract, type Render } from "./field.ts";
import { animationsDone, expectSheet, settle, usePhone } from "./overlay.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

type Range = readonly [start: string, end: string];

export interface DateRangePickerContract extends FieldContract, SpecProps<typeof spec> {
  startName?: string;
  endName?: string;
  min?: string;
  maxDays?: number;
  months?: number;
  defaultValue?: Range | null;
  onValueChange?: (value: Range | null) => void;
}

const contract = uiSdkContract(
  new Set(["data-size"]),
  (node) => node.tag === "svg" || (node.tag === "input" && node.attributes.type === "hidden"),
);

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"][data-open]');
const sheet = () => document.querySelector<HTMLElement>(".culmen-date-picker__content");
const day = (label: string) =>
  document.querySelector<HTMLElement>(`[role="gridcell"][aria-label*="${label}"]`)!;

export function describeDateRangePicker(
  render: Render<DateRangePickerContract>,
  { scripted = true } = {},
) {
  describeField(render, spec, contract, { grouped: true });

  const disposers: (() => void)[] = [];

  const mount = (
    props: Partial<DateRangePickerContract> = {},
    host = document.createElement("main"),
  ) => {
    host.style.cssText =
      "inline-size: 22rem; padding-block-end: 24rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ label: "Stay", ...props }, host));
    const [start, end] = host.querySelectorAll<HTMLInputElement>(".culmen-date-picker__input");
    return {
      start: start!,
      end: end!,
      trigger: host.querySelector<HTMLButtonElement>(".culmen-date-picker__trigger")!,
    };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe("DateRangePicker inputs", () => {
    test("names each input for its end of the range", () => {
      const { start, end } = mount();
      expect(start.getAttribute("aria-label")).toBe("Start date");
      expect(end.getAttribute("aria-label")).toBe("End date");
    });

    test("meets the 24 by 24 CSS pixel target size at the smallest size", () => {
      for (const element of Object.values(mount({ size: "sm" }))) {
        const { width, height } = element.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });
  });

  describe.runIf(scripted)("DateRangePicker calendar", () => {
    describe.each(["light", "dark"])("in %s mode", (mode) => {
      test("passes axe while open with a range chosen", async () => {
        document.body.dataset.mode = mode;
        await userEvent.click(mount({ defaultValue: ["2026-10-14", "2026-10-22"] }).trigger);
        await settle();
        expect(dialog()).not.toBe(null);
        await animationsDone();
        const { violations } = await axe.run(document.body);
        expect(violations.map((violation) => violation.id)).toEqual([]);
      });
    });

    test("stays open after the start, then fills both inputs and closes after the end", async () => {
      const onValueChange = vi.fn();
      const { start, end, trigger } = mount({ onValueChange });
      await userEvent.click(trigger);
      await userEvent.click(day("October 14"));
      expect(dialog()).not.toBe(null);
      expect(onValueChange).not.toHaveBeenCalled();
      await userEvent.click(day("October 22"));
      expect(onValueChange).toHaveBeenLastCalledWith(
        ["2026-10-14", "2026-10-22"],
        expect.anything(),
      );
      expect([start.value, end.value]).toEqual(["10/14/2026", "10/22/2026"]);
      expect(dialog()).toBe(null);
    });

    test("opens as a sheet on a phone, which scrolls both months under the arrows", async () => {
      await usePhone();
      const { start, end, trigger } = mount({
        months: 2,
        defaultValue: ["2026-10-14", "2026-10-22"],
      });
      await userEvent.click(trigger);
      await expectSheet(sheet, ".culmen-calendar__day");
      sheet()!.scrollTop = sheet()!.scrollHeight;
      const next = document.querySelector(".culmen-calendar__next")!.getBoundingClientRect();
      expect(next.top).toBeGreaterThanOrEqual(sheet()!.getBoundingClientRect().top);
      await userEvent.click(day("October 30"));
      await userEvent.click(day("November 3"));
      expect([start.value, end.value]).toEqual(["10/30/2026", "11/03/2026"]);
      await expect.poll(dialog).toBe(null);
    });

    test("reads a range typed into the two inputs", async () => {
      const onValueChange = vi.fn();
      const { start, end } = mount({ onValueChange });
      await userEvent.type(start, "11/03/2026{Enter}");
      await userEvent.type(end, "11/09/2026{Enter}");
      expect(onValueChange).toHaveBeenLastCalledWith(
        ["2026-11-03", "2026-11-09"],
        expect.anything(),
      );
    });

    test("marks an end typed before the start as invalid", async () => {
      const form = document.createElement("form");
      const { start, end } = mount({ startName: "from", endName: "to" }, form);
      await userEvent.type(start, "11/09/2026{Enter}");
      await userEvent.type(end, "11/03/2026{Enter}");
      expect(form.checkValidity()).toBe(false);
    });

    test("says in the field that an end cannot be read", async () => {
      const { end } = mount();
      await userEvent.type(end, "later{Enter}");
      await expect
        .poll(() => document.querySelector(".culmen-field__error")?.textContent)
        .toBe("Enter a valid date.");
    });

    test("a form reset goes back to first dates that are now too far apart", async () => {
      const form = document.body.appendChild(document.createElement("form"));
      const { start, end } = mount(
        { defaultValue: ["2026-10-01", "2026-10-20"], min: "2026-10-09", maxDays: 5 },
        form,
      );
      form.reset();
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect([start.value, end.value]).toEqual(["10/01/2026", "10/20/2026"]);
    });

    test("a form reset takes away an end that cannot be read", async () => {
      const form = document.body.appendChild(document.createElement("form"));
      const { start, end } = mount({ defaultValue: ["2026-10-14", "2026-10-18"] }, form);
      await userEvent.fill(end, "later");
      await userEvent.tab();
      await expect.poll(() => form.textContent).toContain("Enter a valid date.");
      form.reset();
      await expect.poll(() => [start.value, end.value]).toEqual(["10/14/2026", "10/18/2026"]);
      await expect.poll(() => form.textContent).not.toContain("Enter a valid date.");
    });

    test("submits each end as an ISO date under its name and blocks submission when required and empty", async () => {
      const form = document.createElement("form");
      const { trigger } = mount({ startName: "from", endName: "to", required: true }, form);
      expect(form.checkValidity()).toBe(false);
      await userEvent.click(trigger);
      await userEvent.click(day("October 14"));
      await userEvent.click(day("October 22"));
      const data = new FormData(form);
      expect([data.get("from"), data.get("to")]).toEqual(["2026-10-14", "2026-10-22"]);
      expect(form.checkValidity()).toBe(true);
    });
  });
}
