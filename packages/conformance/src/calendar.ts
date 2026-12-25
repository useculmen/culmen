import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/calendar";
import { propCases, type SpecProps } from "@culmen/core";
import { renderMarkup } from "./markup.ts";
import { expectNoAxeViolations, settle, shape } from "./overlay.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export interface CalendarContract extends SpecProps<typeof spec> {
  class?: string;
  defaultValue?: string | string[] | null;
  onValueChange?: (value: unknown) => void;
}

export type Render = (props: CalendarContract, container: HTMLElement) => () => void;

export const month = "2026-10";

export const values = {
  single: "2026-10-14",
  range: ["2026-10-12", "2026-10-16"],
  multiple: ["2026-10-07", "2026-10-21"],
} as const;

export const renderCalendarMarkup: Render = (props, container) => {
  const { defaultValue: _, onValueChange: __, ...given } = props;
  const dispose = renderMarkup(spec)({ ...given, heading: "October 2026" }, container);
  const days = container.querySelectorAll<HTMLElement>(".culmen-calendar__day");
  const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  container.querySelectorAll(".culmen-calendar__weekday").forEach((cell, index) => {
    cell.textContent = names[index]!;
  });
  days.forEach((cell, index) => {
    cell.textContent = String(11 + index);
    cell.setAttribute("aria-label", `October ${11 + index}, 2026`);
    cell.setAttribute("aria-selected", String(index === 3));
    cell.tabIndex = index === 3 ? 0 : -1;
  });
  days[3]!.dataset.selected = "";
  container.querySelector(".culmen-calendar__grid")!.setAttribute("aria-label", "October 2026");
  return () => {
    dispose();
    container.replaceChildren();
  };
};

const calendar = () => document.querySelector<HTMLElement>(".culmen-calendar")!;

const firstWeek = (root: Element) => {
  const copy = root.cloneNode(true) as Element;
  for (const row of copy.querySelectorAll("tbody > tr:not(:first-child)")) row.remove();
  for (const grid of copy.querySelectorAll(".culmen-calendar__grid:not(:first-child)"))
    grid.remove();
  return copy;
};

export function describeCalendar(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = async (props: Partial<CalendarContract> = {}) => {
    const host = document.createElement("main");
    host.style.background = "var(--culmen-color-bg-canvas)";
    document.body.append(host);
    const mode = props.mode ?? "single";
    disposers.push(render({ defaultValue: values[mode] as never, ...props }, host));
    await settle();
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const cases = propCases(spec).map((props) => [JSON.stringify(props), props] as const);

  describe.each(["light", "dark"])("Calendar in %s mode", (mode) => {
    test.each(cases)("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      await mount(props);
      await expectNoAxeViolations();
    });
  });

  describe("Calendar spec conformance", () => {
    test.each(cases)("renders the markup in the spec, a week shown, with %s", async (_, props) => {
      await mount(props);
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({ ...props, heading: "" }, expected));
      expect(shape(firstWeek(calendar()), spec)).toEqual(shape(expected.firstElementChild!, spec));
    });

    test("names each month's grid and announces the heading", async () => {
      await mount();
      const grid = calendar().querySelector(".culmen-calendar__grid")!;
      expect(grid).toHaveAccessibleName("October 2026");
      expect(calendar().querySelector(".culmen-calendar__heading")).toHaveTextContent(
        "October 2026",
      );
      expect(calendar().querySelector(".culmen-calendar__heading")).toHaveAttribute(
        "aria-live",
        "polite",
      );
    });

    test("marks the selected day for assistive technology and colors it", async () => {
      await mount();
      const selected = calendar().querySelector<HTMLElement>("[aria-selected='true']")!;
      expect(selected).toHaveTextContent("14");
      expect(getComputedStyle(selected).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    });

    test("meets the 24 by 24 CSS pixel target size for every day", async () => {
      await mount();
      for (const day of calendar().querySelectorAll(".culmen-calendar__day")) {
        const { width, height } = day.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });

    test.runIf(scripted)("exposes every documented data attribute", async () => {
      await mount();
      for (const attribute of spec.dataAttributes)
        expect(calendar().hasAttribute(attribute)).toBe(true);
    });

    test("draws the month buttons as squares", async () => {
      await mount();
      const buttons = calendar().querySelectorAll(".culmen-calendar__header > button");
      expect(buttons).toHaveLength(2);
      for (const button of buttons) {
        const { width, height } = button.getBoundingClientRect();
        expect(width).toBe(height);
      }
    });

    test("defines every documented CSS variable", async () => {
      await mount();
      const style = getComputedStyle(calendar());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the calendar", async () => {
      await mount({ class: "app-booking" });
      expect(calendar().classList).toContain("app-booking");
    });
  });

  describe.runIf(scripted)("Calendar behavior", () => {
    test("picks a day with the pointer and reports it", async () => {
      const onValueChange = vi.fn();
      await mount({ onValueChange });
      await userEvent.click(calendar().querySelector("[data-value='2026-10-22']")!);
      expect(onValueChange).toHaveBeenCalledWith("2026-10-22");
      expect(calendar().querySelector("[data-value='2026-10-22']")).toHaveAttribute(
        "aria-selected",
        "true",
      );
    });

    test("moves focus by day and week with the arrow keys and picks with Enter", async () => {
      const onValueChange = vi.fn();
      await mount({ onValueChange });
      calendar().querySelector<HTMLElement>("[tabindex='0']")!.focus();
      await userEvent.keyboard("{ArrowRight}{ArrowDown}{Enter}");
      expect(document.activeElement).toHaveAttribute("data-value", "2026-10-22");
      expect(onValueChange).toHaveBeenCalledWith("2026-10-22");
    });

    test("shows the next month from Next", async () => {
      await mount();
      await userEvent.click(calendar().querySelector(".culmen-calendar__next")!);
      await expect
        .poll(() => calendar().querySelector(".culmen-calendar__heading")?.textContent)
        .toBe("November 2026");
    });

    test("shades the days between the ends of a range", async () => {
      await mount({ mode: "range" });
      const middle = calendar().querySelector<HTMLElement>("[data-value='2026-10-14']")!;
      const start = calendar().querySelector<HTMLElement>("[data-value='2026-10-12']")!;
      expect(middle.hasAttribute("data-range-middle")).toBe(true);
      expect(getComputedStyle(middle).backgroundColor).not.toBe(
        getComputedStyle(start).backgroundColor,
      );
      expect(getComputedStyle(middle).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    });
  });

  describe("Calendar in forced colors", () => {
    test.runIf(server.browser === "chromium")(
      "shows the selected day in the system highlight colors",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          await mount();
          const probe = document.createElement("div");
          probe.style.cssText = "forced-color-adjust: none; background: Highlight";
          document.body.append(probe);
          const selected = calendar().querySelector("[aria-selected='true']")!;
          expect(getComputedStyle(selected).backgroundColor).toBe(
            getComputedStyle(probe).backgroundColor,
          );
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });
}
