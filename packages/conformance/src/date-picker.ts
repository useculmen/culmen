import spec from "@culmen/core/specs/date-picker";
import type { SpecProps } from "@culmen/core";
import axe from "axe-core";
import { describeField, uiSdkContract, type FieldContract, type Render } from "./field.ts";
import { animationsDone, expectSheet, settle, usePhone } from "./overlay.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export interface DatePickerContract extends FieldContract, SpecProps<typeof spec> {
  placeholder?: string;
  name?: string;
  min?: string;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
}

const contract = uiSdkContract(
  new Set(["data-size"]),
  (node) => node.tag === "svg" || (node.tag === "input" && node.attributes.type === "hidden"),
);

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"][data-open]');
const day = (label: string) =>
  document.querySelector<HTMLElement>(`[role="gridcell"][aria-label*="${label}"]`)!;

export function describeDatePicker(render: Render<DatePickerContract>, { scripted = true } = {}) {
  describeField(render, spec, contract);

  const disposers: (() => void)[] = [];

  const mount = (
    props: Partial<DatePickerContract> = {},
    host = document.createElement("main"),
  ) => {
    host.style.cssText =
      "inline-size: 20rem; padding-block-end: 24rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ label: "Due date", ...props }, host));
    return {
      input: host.querySelector<HTMLInputElement>(".culmen-date-picker__input")!,
      trigger: host.querySelector<HTMLButtonElement>(".culmen-date-picker__trigger")!,
    };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe("DatePicker input", () => {
    test("forwards native attributes to the input", () => {
      expect(mount({ placeholder: "MM/DD/YYYY" }).input.placeholder).toBe("MM/DD/YYYY");
    });

    test("meets the 24 by 24 CSS pixel target size at the smallest size", () => {
      for (const element of Object.values(mount({ size: "sm" }))) {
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
          expect(style.borderTopColor).not.toBe("rgba(0, 0, 0, 0)");
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });

  describe.runIf(scripted)("DatePicker calendar", () => {
    describe.each(["light", "dark"])("in %s mode", (mode) => {
      test("passes axe while open with a date chosen", async () => {
        document.body.dataset.mode = mode;
        await userEvent.click(mount({ defaultValue: "2026-10-14" }).trigger);
        await settle();
        expect(dialog()).not.toBe(null);
        await animationsDone();
        const { violations } = await axe.run(document.body);
        expect(violations.map((violation) => violation.id)).toEqual([]);
      });
    });

    test("picks a day by pointer, fills the input and returns focus", async () => {
      const onValueChange = vi.fn();
      const { input, trigger } = mount({ onValueChange });
      await userEvent.click(trigger);
      expect(trigger.getAttribute("aria-expanded")).toBe("true");
      await userEvent.click(day("October 22"));
      expect(onValueChange).toHaveBeenLastCalledWith("2026-10-22", expect.anything());
      expect(input.value).toBe("10/22/2026");
      expect(dialog()).toBe(null);
      expect(document.activeElement).toBe(trigger);
    });

    test("opens as a sheet on a phone", async () => {
      await usePhone();
      const { input, trigger } = mount({ defaultValue: "2026-10-14" });
      await userEvent.click(trigger);
      await expectSheet(
        () => document.querySelector(".culmen-date-picker__content"),
        ".culmen-calendar__day",
      );
      await userEvent.click(day("October 22"));
      expect(input.value).toBe("10/22/2026");
      await expect.poll(dialog).toBe(null);
    });

    test("moves through days with the arrow keys and picks with Enter", async () => {
      const onValueChange = vi.fn();
      const { trigger } = mount({ defaultValue: "2026-10-14", onValueChange });
      await userEvent.click(trigger);
      await settle();
      expect(document.activeElement).toBe(day("October 14"));
      await userEvent.keyboard("{ArrowDown}{ArrowRight}{Enter}");
      expect(onValueChange).toHaveBeenLastCalledWith("2026-10-22", expect.anything());
    });

    test("reads a typed date on Enter", async () => {
      const onValueChange = vi.fn();
      const { input } = mount({ onValueChange });
      await userEvent.type(input, "11/03/2026{Enter}");
      expect(onValueChange).toHaveBeenLastCalledWith("2026-11-03", expect.anything());
    });

    test("says that it cannot read the text, until the text is a date", async () => {
      const { input } = mount();
      const message = () =>
        (input.getAttribute("aria-describedby") ?? "")
          .split(" ")
          .map((id) => document.getElementById(id)?.textContent)
          .includes("Enter a valid date.");
      expect(message()).toBe(false);
      await userEvent.type(input, "someday{Enter}");
      await expect.poll(message).toBe(true);
      expect(input.getAttribute("aria-invalid")).toBe("true");
      await userEvent.clear(input);
      await userEvent.type(input, "10/14/2026{Enter}");
      await expect.poll(message).toBe(false);
      expect(input.hasAttribute("aria-invalid")).toBe(false);
    });

    test.each([
      ["without a name", {}, ""],
      ["with a name", { name: "due" }, ""],
      ["with a first date", { defaultValue: "2026-10-14" }, "10/14/2026"],
      ["with a date the app holds", { value: "2026-10-14" }, "10/14/2026"],
    ])("a form reset takes away the text and its message %s", async (_name, props, text) => {
      const form = document.body.appendChild(document.createElement("form"));
      const onValueChange = vi.fn();
      const { input } = mount({ ...props, onValueChange }, form);
      await userEvent.fill(input, "someday");
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => form.textContent).toContain("Enter a valid date.");
      form.reset();
      await expect.poll(() => input.value).toBe(text);
      await expect.poll(() => form.textContent).not.toContain("Enter a valid date.");
      expect(input.hasAttribute("aria-invalid")).toBe(false);
      expect(onValueChange).not.toHaveBeenCalled();
    });

    test("a form reset goes back to a first date before the earliest one", async () => {
      const form = document.body.appendChild(document.createElement("form"));
      const onValueChange = vi.fn();
      const { input } = mount(
        { defaultValue: "2026-10-01", min: "2026-10-09", onValueChange },
        form,
      );
      form.reset();
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(input.value).toBe("10/01/2026");
      expect(onValueChange).not.toHaveBeenCalled();
      await userEvent.fill(input, "10/20/2026");
      await userEvent.tab();
      form.reset();
      await expect
        .poll(() => onValueChange.mock.calls.map(([value]) => value))
        .toEqual(["2026-10-20", "2026-10-01"]);
      expect(input.value).toBe("10/01/2026");
      await userEvent.fill(input, "10/02/2026");
      await userEvent.tab();
      await expect.poll(() => form.textContent).toContain("Enter a valid date.");
    });

    test("a form reset goes back to the first date and reports it once", async () => {
      const form = document.body.appendChild(document.createElement("form"));
      const onValueChange = vi.fn();
      const { input } = mount({ defaultValue: "2026-10-14", onValueChange }, form);
      await userEvent.fill(input, "11/03/2026");
      await userEvent.tab();
      form.reset();
      await expect
        .poll(() => onValueChange.mock.calls.map(([value]) => value))
        .toEqual(["2026-11-03", "2026-10-14"]);
      expect(input.value).toBe("10/14/2026");
    });

    test("closes with Escape without choosing and returns focus", async () => {
      const onValueChange = vi.fn();
      const { trigger } = mount({ onValueChange });
      await userEvent.click(trigger);
      await settle();
      await userEvent.keyboard("{Escape}");
      expect(dialog()).toBe(null);
      expect(onValueChange).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(trigger);
    });

    test("submits an ISO date under its name and blocks submission when required and empty", async () => {
      const form = document.createElement("form");
      const { trigger } = mount({ name: "due", required: true }, form);
      expect(form.checkValidity()).toBe(false);
      await userEvent.click(trigger);
      await userEvent.click(day("October 22"));
      expect(new FormData(form).get("due")).toBe("2026-10-22");
      expect(form.checkValidity()).toBe(true);
    });
  });
}
