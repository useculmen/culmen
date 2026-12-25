import spec from "@culmen/core/specs/time";
import { followsClock, timeView, type SpecProps } from "@culmen/core";
import { describe, expect, test } from "vitest";
import { renderMarkup } from "./markup.ts";
import { describeStatic } from "./static.ts";

export type TimeContract = SpecProps<typeof spec> & {
  value: string;
  timeZone?: string;
  class?: string;
};

export type Render = (props: TimeContract, container: HTMLElement) => () => void;

export const renderTimeMarkup: Render = (
  { value, format = "date", timeZone, class: className },
  container,
) => {
  const dispose = renderMarkup(spec)({ ...(className && { class: className }) }, container);
  const root = container.lastElementChild!;
  const view = timeView(value, { format, locale: undefined, timeZone, isLocal: true })!;
  root.setAttribute("datetime", view.dateTime);
  root.setAttribute("title", view.title);
  if (followsClock(format)) root.setAttribute("aria-live", "off");
  root.textContent = view.text;
  return dispose;
};

export function describeTime(render: Render) {
  const mount = describeStatic(spec, render, { value: "2027-01-14" }, renderTimeMarkup);

  describe("Time text", () => {
    test("writes a calendar day as that day in every time zone", () => {
      const time = mount({ timeZone: "Pacific/Honolulu" });
      expect(time.textContent).toBe("Jan 14, 2027");
      expect(time.title).toBe("Thursday, January 14, 2027");
      expect(time.getAttribute("datetime")).toBe("2027-01-14");
    });

    test("writes a moment in the time zone given", () => {
      const time = mount({ value: "2027-01-14T23:30:00Z", timeZone: "Asia/Tokyo" });
      expect(time.textContent).toBe("Jan 15, 2027");
      expect(time.title).toContain("Friday, January 15, 2027");
      expect(time.getAttribute("datetime")).toBe("2027-01-14T23:30:00.000Z");
    });

    test("says how long ago, and never announces it", () => {
      const time = mount({ value: "2001-01-14T09:30:00Z", format: "relative" });
      expect(time.textContent).toMatch(/^\d+ years ago$/);
      expect(time.getAttribute("aria-live")).toBe("off");
      expect(mount().hasAttribute("aria-live")).toBe(false);
    });
  });
}
