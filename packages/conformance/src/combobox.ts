import spec from "@culmen/core/specs/combobox";
import type { SpecProps } from "@culmen/core";
import axe from "axe-core";
import { animationsDone } from "./overlay.ts";
import { describeField, uiSdkContract, type FieldContract, type Render } from "./field.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export const comboboxItems = [
  { value: "nl", label: "Netherlands" },
  { value: "nz", label: "New Zealand", disabled: true },
  { value: "ni", label: "Nicaragua" },
  { value: "no", label: "Norway" },
  { value: "pe", label: "Peru" },
] as const;

export interface ComboboxContract extends FieldContract, SpecProps<typeof spec> {
  placeholder?: string;
  name?: string;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
}

const contract = uiSdkContract(new Set(["data-size"]), (node) => node.tag === "textarea");

const listbox = () => document.querySelector<HTMLElement>('[role="listbox"]');
const visible = () =>
  [...document.querySelectorAll<HTMLElement>('[role="option"]:not([hidden])')].map(
    (option) => option.textContent,
  );

export function describeCombobox(render: Render<ComboboxContract>, { scripted = true } = {}) {
  describeField(render, spec, contract);

  const disposers: (() => void)[] = [];

  const mount = (props: Partial<ComboboxContract> = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 20rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ label: "Country", ...props }, host));
    return {
      input: host.querySelector<HTMLInputElement>('[role="combobox"]')!,
      trigger: host.querySelector<HTMLButtonElement>(".culmen-combobox__trigger")!,
    };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe("Combobox input", () => {
    test("forwards native attributes to the input", () => {
      expect(mount({ placeholder: "Search countries" }).input.placeholder).toBe("Search countries");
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

  describe.runIf(scripted)("Combobox list", () => {
    describe.each(["light", "dark"])("in %s mode", (mode) => {
      test("passes axe while filtered, with an option highlighted and one selected", async () => {
        document.body.dataset.mode = mode;
        const { input } = mount({ defaultValue: "no" });
        await userEvent.click(input);
        await userEvent.keyboard("{ArrowDown}");
        expect(document.querySelector("[data-highlighted]")).not.toBe(null);
        expect(document.querySelector("[data-selected]")).not.toBe(null);
        await animationsDone();
        const { violations } = await axe.run(document.body);
        expect(violations.map((violation) => violation.id)).toEqual([]);
      });
    });

    test("filters as the user types and chooses with the keyboard", async () => {
      const onValueChange = vi.fn();
      const { input } = mount({ onValueChange });
      await userEvent.type(input, "ni");
      expect(input.getAttribute("aria-expanded")).toBe("true");
      expect(visible()).toEqual(["Nicaragua"]);
      await userEvent.keyboard("{ArrowDown}{Enter}");
      expect(onValueChange).toHaveBeenLastCalledWith("ni", expect.anything());
      expect(input.value).toBe("Nicaragua");
      expect(input.getAttribute("aria-expanded")).toBe("false");
    });

    test("skips disabled options", async () => {
      const onValueChange = vi.fn();
      const { input } = mount({ onValueChange });
      await userEvent.type(input, "n");
      await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
      expect(onValueChange).toHaveBeenLastCalledWith("ni", expect.anything());
    });

    test("says so when nothing matches", async () => {
      const { input } = mount();
      await userEvent.type(input, "xyz");
      expect(visible()).toEqual([]);
      expect(document.querySelector('[role="status"]')!.textContent).not.toBe("");
    });

    test("opens the whole list from the button and closes with Escape", async () => {
      const onValueChange = vi.fn();
      const { input, trigger } = mount({ onValueChange });
      await userEvent.click(trigger);
      expect(visible()).toEqual(comboboxItems.map((item) => item.label));
      await userEvent.keyboard("{Escape}");
      expect(input.getAttribute("aria-expanded")).toBe("false");
      expect(onValueChange).not.toHaveBeenCalled();
    });

    test("chooses by pointer", async () => {
      const { input, trigger } = mount();
      await userEvent.click(trigger);
      await userEvent.click(listbox()!.querySelector<HTMLElement>('[role="option"]:last-child')!);
      expect(input.value).toBe("Peru");
    });

    test("stays as given while controlled", async () => {
      const onValueChange = vi.fn();
      const { input, trigger } = mount({ value: "pe", onValueChange });
      await userEvent.click(trigger);
      await userEvent.click(listbox()!.querySelector<HTMLElement>('[role="option"]')!);
      expect(onValueChange).toHaveBeenCalledWith("nl", expect.anything());
      expect(input.value).toBe("Peru");
    });

    test("submits its value under its name and blocks submission when required and empty", async () => {
      const form = document.createElement("form");
      document.body.append(form);
      disposers.push(render({ label: "Country", name: "country", required: true }, form));
      expect(form.checkValidity()).toBe(false);
      await userEvent.type(form.querySelector('[role="combobox"]')!, "peru{ArrowDown}{Enter}");
      expect(new FormData(form).get("country")).toBe("pe");
      expect(form.checkValidity()).toBe(true);
    });
  });
}
