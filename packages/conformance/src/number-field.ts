import spec from "@culmen/core/specs/number-field";
import type { SpecProps } from "@culmen/core";
import { describeField, uiSdkContract, type FieldContract, type Render } from "./field.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export interface NumberFieldContract extends FieldContract, SpecProps<typeof spec> {
  name?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
  format?: Intl.NumberFormatOptions;
  locale?: string;
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
}

const contract = uiSdkContract(
  new Set(["data-size"]),
  (node) => node.tag === "input" && node.attributes.type === "hidden",
);

export function describeNumberField(render: Render<NumberFieldContract>, { scripted = true } = {}) {
  describeField(render, spec, contract);

  const disposers: (() => void)[] = [];

  const mount = (props: Partial<NumberFieldContract> = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 20rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ label: "Seats", ...props }, host));
    return {
      input: host.querySelector<HTMLInputElement>(".culmen-number-field__input")!,
      decrement: host.querySelector<HTMLButtonElement>(".culmen-number-field__decrement")!,
      increment: host.querySelector<HTMLButtonElement>(".culmen-number-field__increment")!,
    };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
  });

  describe("NumberField input", () => {
    test("forwards native attributes to the input", () => {
      expect(mount({ placeholder: "0" }).input.placeholder).toBe("0");
    });

    test("meets the 24 by 24 CSS pixel target size at the smallest size", () => {
      const { decrement, increment, input } = mount({ size: "sm" });
      for (const element of [decrement, increment, input]) {
        const { width, height } = element.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });

    test.runIf(scripted)("steps with the arrow keys, Page Up and the buttons", async () => {
      const onValueChange = vi.fn();
      const { input, increment, decrement } = mount({ defaultValue: 5, onValueChange });
      input.focus();
      await userEvent.keyboard("{ArrowUp}");
      await userEvent.keyboard("{PageUp}");
      await userEvent.click(decrement);
      await userEvent.click(increment);
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([6, 16, 15, 16]);
      expect(input.value).toBe("16");
    });

    test.runIf(scripted)("stops at the limits and disables the button there", async () => {
      const { input, increment, decrement } = mount({ min: 0, max: 2, defaultValue: 1 });
      await userEvent.click(increment);
      expect(input.value).toBe("2");
      expect(increment.disabled).toBe(true);
      expect(decrement.disabled).toBe(false);
    });

    test.runIf(scripted)("formats the value for the locale and submits the plain number", () => {
      const form = document.createElement("form");
      const { input } = mount({
        name: "price",
        locale: "en-US",
        format: { style: "currency", currency: "USD" },
        defaultValue: 1234.5,
      });
      form.append(input.closest(".culmen-field")!);
      document.body.append(form);
      expect(input.value).toBe("$1,234.50");
      expect(new FormData(form).get("price")).toBe("1234.5");
    });

    test.runIf(scripted)("stays as given while controlled", async () => {
      const onValueChange = vi.fn();
      const { input, increment } = mount({ value: 3, onValueChange });
      await userEvent.click(increment);
      expect(onValueChange).toHaveBeenCalledWith(4, expect.anything());
      expect(input.value).toBe("3");
    });

    test.runIf(server.browser === "chromium")(
      "keeps a visible boundary in forced colors",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const style = getComputedStyle(
            mount().input.closest<HTMLElement>(".culmen-number-field__group")!,
          );
          expect(style.borderTopStyle).toBe("solid");
          expect(Number.parseFloat(style.borderTopWidth)).toBeGreaterThanOrEqual(1);
          expect(style.borderTopColor).not.toBe("rgba(0, 0, 0, 0)");
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });
}
