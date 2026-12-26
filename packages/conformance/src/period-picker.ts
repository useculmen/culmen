import spec from "@culmen/core/specs/period-picker";
import { sharedAnnouncer, type SpecProps } from "@culmen/core";
import { describeField, uiSdkContract, type FieldContract, type Render } from "./field.ts";
import type { Structure } from "./markup.ts";
import { animationsDone, expectNoAxeViolations } from "./overlay.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

type Details = { reason: string; cancel: () => void };

export interface PeriodPickerContract extends FieldContract, SpecProps<typeof spec> {
  placeholder?: string;
  name?: string;
  min?: string;
  max?: string;
  locale?: string;
  today?: string;
  presets?: readonly { label: string; value: string }[];
  clearable?: boolean;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null, details: Details) => void;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean, details: Details) => void;
  year?: number;
  defaultYear?: number;
  onYearChange?: (year: number, details: Details) => void;
}

const filtered = uiSdkContract(new Set(["data-size", "data-unit"]), () => false);

const withoutUnitName = (node: Structure): Structure => ({
  ...node,
  attributes: {
    ...node.attributes,
    ...(node.attributes["aria-haspopup"] && { "aria-label": "Choose" }),
  },
  children: node.children.map(withoutUnitName),
});

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');
const heading = () => dialog()?.querySelector("h2")?.textContent;
const option = (name: string) =>
  document.querySelector<HTMLElement>(`[role="gridcell"][aria-label="${name}"]`)!;
const focused = () => document.activeElement?.getAttribute("aria-label");
const type = async (input: HTMLInputElement, text: string) => {
  await userEvent.fill(input, text);
  await userEvent.keyboard("{Enter}");
};

export function describePeriodPicker(
  render: Render<PeriodPickerContract>,
  { scripted = true } = {},
) {
  describeField(render, spec, (node) => withoutUnitName(filtered(node)));

  const disposers: (() => void)[] = [];

  const mount = (props: Partial<PeriodPickerContract> = {}, tag = "main") => {
    const host = document.createElement(tag);
    host.style.cssText =
      "display: block; inline-size: 20rem; padding-block-end: 24rem; background: var(--culmen-color-bg-canvas)";
    host.addEventListener("submit", (event) => event.preventDefault());
    document.body.append(host);
    disposers.push(
      render({ label: "Report", locale: "en-US", today: "2026-10-09", ...props }, host),
    );
    return {
      host,
      input: host.querySelector<HTMLInputElement>(".culmen-date-picker__input")!,
      trigger: host.querySelector<HTMLButtonElement>(".culmen-date-picker__trigger")!,
    };
  };

  const open = async (props: Partial<PeriodPickerContract> = {}, tag?: string) => {
    const mounted = mount(props, tag);
    await userEvent.click(mounted.trigger);
    await expect.poll(dialog).not.toBe(null);
    await animationsDone();
    return mounted;
  };

  afterEach(() => {
    vi.restoreAllMocks();
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe("PeriodPicker field", () => {
    test("forwards native attributes to the input", () => {
      expect(mount({ placeholder: "Any month" }).input.placeholder).toBe("Any month");
    });

    test("meets the 24 by 24 CSS pixel target size at the smallest size", () => {
      const { input, trigger } = mount({ size: "sm" });
      for (const element of [input, trigger]) {
        const { width, height } = element.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });

    test.runIf(server.browser === "chromium")(
      "keeps a visible boundary in forced colors",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const style = getComputedStyle(mount().input.parentElement!);
          expect(style.borderTopStyle).toBe("solid");
          expect(Number.parseFloat(style.borderTopWidth)).toBeGreaterThanOrEqual(1);
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });

  describe.runIf(scripted)("PeriodPicker text", () => {
    test.each([
      ["month", "en-US", "12/2026", "2026-12", "December 2026"],
      ["month", "en-US", "dec 2026", "2026-12", "December 2026"],
      ["month", "de-DE", "12.2026", "2026-12", "Dezember 2026"],
      ["month", "de-DE", "Dez 2026", "2026-12", "Dezember 2026"],
      ["month", "en-US", "2026-12-24", "2026-12", "December 2026"],
      ["quarter", "en-US", "2026-Q4", "2026-Q4", "Q4 2026"],
      ["quarter", "de-DE", "2026 q4", "2026-Q4", "Q4 2026"],
      ["year", "en-US", "2026", "2026", "2026"],
    ] as const)("reads a %s in %s typed as %j", async (unit, locale, text, value, shown) => {
      const onValueChange = vi.fn();
      const { input, trigger } = mount({ unit, locale, onValueChange });
      await type(input, text);
      expect(onValueChange.mock.calls.map(([next]) => next)).toEqual([value]);
      expect(onValueChange.mock.calls[0]![1].reason).toBe("input-commit");
      expect(input.value).toBe(shown);
      expect(trigger.getAttribute("aria-label")).toBe(`Choose ${unit}, ${shown}`);
    });

    test("reads the text when the field loses focus and says what a short form became", async () => {
      const say = vi.spyOn(sharedAnnouncer(), "say");
      const { input } = mount();
      await userEvent.fill(input, "3/2026");
      await userEvent.tab();
      expect(input.value).toBe("March 2026");
      await type(input, "4/2026");
      expect(say.mock.calls.map(([words]) => words)).toEqual(["April 2026"]);
    });

    test.each([
      ["month", "13/2026", {}, "Enter a month, such as October 2026."],
      ["quarter", "Q5 2026", {}, "Enter a quarter, such as Q4 2026."],
      ["year", "26", {}, "Enter a year, such as 2026."],
      ["month", "Jan 2026", { min: "2026-03" }, "Enter March 2026 or later."],
      ["quarter", "Q1 2027", { max: "2026-Q4" }, "Enter Q4 2026 or earlier."],
    ] as const)(
      "keeps a %s typed as %j that it refuses, and says why",
      async (unit, text, limits, message) => {
        const say = vi.spyOn(sharedAnnouncer(), "say");
        const onValueChange = vi.fn();
        const { host, input } = mount({ unit, ...limits, onValueChange }, "form");
        await type(input, text);
        expect(input.value).toBe(text);
        expect(input.getAttribute("aria-invalid")).toBe("true");
        const error = document.getElementById(input.getAttribute("aria-describedby")!);
        expect(error?.textContent).toBe(message);
        expect((host as HTMLElement as HTMLFormElement).checkValidity()).toBe(false);
        await userEvent.tab();
        expect(say.mock.calls.map(([words]) => words.trim())).toEqual([message]);
        expect(onValueChange).not.toHaveBeenCalled();
        await type(input, "");
        expect(input.hasAttribute("aria-invalid")).toBe(false);
        expect(input.hasAttribute("aria-describedby")).toBe(false);
      },
    );

    test("leaves Enter to an input method that is still composing", () => {
      const onValueChange = vi.fn();
      const { input } = mount({ onValueChange });
      input.value = "Dec 2026";
      input.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true }),
      );
      expect(onValueChange).not.toHaveBeenCalled();
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      expect(onValueChange).toHaveBeenCalledOnce();
    });

    test("shows the error of the app in place of its own", async () => {
      const { host, input } = mount({ error: "Pick a closed month." });
      await type(input, "someday");
      expect(host.querySelector(".culmen-field__error")!.textContent).toBe("Pick a closed month.");
      expect(input.getAttribute("aria-invalid")).toBe("true");
    });

    test("empties the field from the text and from the clear button", async () => {
      const onValueChange = vi.fn();
      const { host, input } = mount({ defaultValue: "2026-08", clearable: true, onValueChange });
      await type(input, "");
      expect(onValueChange).toHaveBeenLastCalledWith(null, expect.anything());
      const clear = host.querySelector<HTMLElement>(".culmen-date-picker__clear")!;
      expect(clear.checkVisibility()).toBe(false);
      await type(input, "Aug 2026");
      await userEvent.click(clear);
      expect(input.value).toBe("");
      expect(onValueChange.mock.calls.map(([next]) => next)).toEqual([null, "2026-08", null]);
      expect(document.activeElement).toBe(input);
    });

    test("submits the value under its name and blocks an empty required field", async () => {
      const { host, input } = mount({ name: "month", required: true }, "form");
      const form = host as HTMLElement as HTMLFormElement;
      expect(form.checkValidity()).toBe(false);
      await type(input, "Dec 2026");
      expect([...new FormData(form)]).toEqual([["month", "2026-12"]]);
      expect(form.checkValidity()).toBe(true);
    });

    test("a form reset goes back to the first period and takes the message away", async () => {
      const onValueChange = vi.fn();
      const { host, input } = mount({ defaultValue: "2026-08", onValueChange }, "form");
      const form = host as HTMLElement as HTMLFormElement;
      await type(input, "Dec 2026");
      await userEvent.fill(input, "someday");
      await userEvent.tab();
      expect(input.getAttribute("aria-invalid")).toBe("true");
      form.reset();
      await expect.poll(() => input.hasAttribute("aria-invalid")).toBe(false);
      expect(input.value).toBe("August 2026");
      expect(onValueChange.mock.calls.map(([next]) => next)).toEqual(["2026-12", "2026-08"]);
    });

    test("shows the value again when the app holds another one", async () => {
      const onValueChange = vi.fn();
      const { input } = mount({ value: "2026-08", onValueChange });
      await type(input, "Dec 2026");
      expect(onValueChange).toHaveBeenCalledOnce();
      expect(input.value).toBe("August 2026");
    });
  });

  describe.runIf(scripted)("PeriodPicker popup", () => {
    describe.each(["light", "dark"])("in %s mode", (mode) => {
      test.each(["month", "quarter", "year"] as const)("passes axe with %s open", async (unit) => {
        document.body.dataset.mode = mode;
        await open({
          unit,
          defaultValue: { month: "2026-08", quarter: "2026-Q3", year: "2026" }[unit],
          min: { month: "2026-02", quarter: "2026-Q2", year: "2020" }[unit],
          presets: [
            { label: "Now", value: { month: "2026-10", quarter: "2026-Q4", year: "2026" }[unit] },
          ],
        });
        await expectNoAxeViolations();
      });
    });

    test("picks a period by pointer, fills the input and returns focus", async () => {
      const onValueChange = vi.fn();
      const { input, trigger } = await open({ onValueChange });
      expect(trigger.getAttribute("aria-expanded")).toBe("true");
      expect(dialog()!.getAttribute("aria-label")).toBe("Choose month");
      expect(option("October 2026").getAttribute("aria-current")).toBe("date");
      await userEvent.click(option("December 2026"));
      expect(onValueChange).toHaveBeenCalledWith("2026-12", expect.anything());
      expect(input.value).toBe("December 2026");
      expect(trigger.getAttribute("aria-label")).toBe("Choose month, December 2026");
      await expect.poll(dialog).toBe(null);
      expect(document.activeElement).toBe(trigger);
    });

    test("opens on the value, with one tab stop, and marks it as selected", async () => {
      await open({ defaultValue: "2025-08", defaultYear: 2020 });
      expect(heading()).toBe("2025");
      await expect.poll(focused).toBe("August 2025");
      expect(document.querySelectorAll('[role="gridcell"][tabindex="0"]').length).toBe(1);
      expect(
        [...document.querySelectorAll('[aria-selected="true"]')].map((each) => each.ariaLabel),
      ).toEqual(["August 2025"]);
    });

    test("turns the page when the arrow keys pass the end of a year, and stops at min", async () => {
      const onYearChange = vi.fn();
      await open({ defaultValue: "2026-02", min: "2025-11", onYearChange });
      await expect.poll(focused).toBe("February 2026");
      await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
      expect([focused(), heading()]).toEqual(["December 2025", "2025"]);
      expect(onYearChange).toHaveBeenCalledExactlyOnceWith(2025, expect.anything());
      await userEvent.keyboard("{ArrowLeft}{ArrowLeft}{ArrowLeft}");
      expect(focused()).toBe("November 2025");
      expect(option("October 2025").getAttribute("aria-disabled")).toBe("true");
      await userEvent.keyboard("{ArrowDown}");
      expect([focused(), heading()]).toEqual(["February 2026", "2026"]);
      await userEvent.keyboard("{End}{Home}{ArrowDown}{End}{PageDown}{PageUp}{Enter}");
      await expect.poll(dialog).toBe(null);
      expect(document.querySelector<HTMLInputElement>("input")!.value).toBe("June 2026");
    });

    test("moves a year for a row of quarters, and twelve years for a page of years", async () => {
      await open({ unit: "quarter", defaultValue: "2026-Q3" });
      await expect.poll(focused).toBe("Q3 2026");
      await userEvent.keyboard("{ArrowUp}{ArrowRight}{ArrowRight}");
      expect([focused(), heading()]).toEqual(["Q1 2026", "2026"]);
      await userEvent.keyboard("{Escape}");
      await expect.poll(dialog).toBe(null);
      await open({ unit: "year", defaultValue: "2026" });
      expect(heading()).toBe("2016 – 2027");
      await expect.poll(focused).toBe("2026");
      await userEvent.keyboard("{ArrowDown}");
      expect([focused(), heading()]).toEqual(["2029", "2028 – 2039"]);
      await userEvent.keyboard("{PageUp}");
      expect(focused()).toBe("2017");
    });

    test("turns the page with its buttons, up to the limits", async () => {
      await open({ defaultValue: "2026-08", min: "2025-06", max: "2026-12" });
      const [previous, next] = ["Previous year", "Next year"].map((name) =>
        dialog()!.querySelector<HTMLElement>(`[aria-label="${name}"]`)!,
      );
      expect(next!.getAttribute("aria-disabled")).toBe("true");
      next!.click();
      expect(heading()).toBe("2026");
      await userEvent.click(previous!);
      expect(heading()).toBe("2025");
      expect(previous!.getAttribute("aria-disabled")).toBe("true");
      expect(document.querySelectorAll('[role="gridcell"][tabindex="0"]').length).toBe(1);
      option("May 2025").click();
      expect(dialog()).not.toBe(null);
      expect(document.querySelector<HTMLInputElement>("input")!.value).toBe("August 2026");
    });

    test("picks a preset and offers none outside the limits", async () => {
      const { input } = await open({
        min: "2026-09",
        presets: [
          { label: "Last month", value: "2026-09" },
          { label: "Last year", value: "2025-10" },
        ],
      });
      const [last, year] = dialog()!.querySelectorAll<HTMLButtonElement>("[aria-pressed]");
      expect(year!.disabled).toBe(true);
      await userEvent.click(last!);
      expect(input.value).toBe("September 2026");
      await expect.poll(dialog).toBe(null);
    });

    test("stays open and keeps the value when the app refuses a pick", async () => {
      const { input } = await open({
        defaultValue: "2026-08",
        onValueChange: (_, details) => details.cancel(),
      });
      await userEvent.click(option("December 2026"));
      expect(input.value).toBe("August 2026");
      expect(option("August 2026").getAttribute("aria-selected")).toBe("true");
      expect(dialog()).not.toBe(null);
    });

    test("closes with Escape without picking and returns focus", async () => {
      const onValueChange = vi.fn();
      const onOpenChange = vi.fn();
      const { trigger } = await open({ onValueChange, onOpenChange });
      await expect.poll(focused).toBe("October 2026");
      await userEvent.keyboard("{Escape}");
      await expect.poll(dialog).toBe(null);
      expect(onValueChange).not.toHaveBeenCalled();
      expect(onOpenChange.mock.calls.map(([next]) => next)).toEqual([true, false]);
      expect(document.activeElement).toBe(trigger);
    });

    test("closes from its button, and opens from the input with Alt and the down arrow", async () => {
      const { input, trigger } = await open();
      await userEvent.click(trigger);
      await expect.poll(dialog).toBe(null);
      input.focus();
      await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
      await expect.poll(focused).toBe("October 2026");
    });

    test("stays open while the app holds it open", async () => {
      const onOpenChange = vi.fn();
      mount({ open: true, onOpenChange });
      await expect.poll(dialog).not.toBe(null);
      expect(document.activeElement).toBe(document.body);
      option("October 2026").focus();
      await userEvent.keyboard("{Escape}");
      expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false, expect.anything());
      await animationsDone();
      expect(dialog()).not.toBe(null);
    });

    test("shows the year the app holds", async () => {
      const onYearChange = vi.fn();
      await open({ year: 2024, onYearChange });
      await userEvent.click(dialog()!.querySelector('[aria-label="Next year"]')!);
      expect(onYearChange).toHaveBeenCalledExactlyOnceWith(2025, expect.anything());
      expect(heading()).toBe("2024");
    });
  });
}
