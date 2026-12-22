import spec from "@culmen/core/specs/slider";
import type { SpecProps } from "@culmen/core";
import { describeField, type FieldContract, type Render } from "./field.ts";
import type { Structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

export interface SliderContract extends FieldContract, SpecProps<typeof spec> {
  name?: string;
  min?: number;
  max?: number;
  step?: number;
  format?: Intl.NumberFormatOptions;
  locale?: string;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
}

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => name !== "style"),
  ),
  children: node.children.map(contract),
  text: node.tag === "output" ? null : node.text,
});

export function describeSlider(render: Render<SliderContract>, { scripted = true } = {}) {
  describeField(render, spec, contract);

  const disposers: (() => void)[] = [];

  const mount = (props: Partial<SliderContract> = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 20rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ label: "Volume", ...props }, host));
    return {
      input: host.querySelector<HTMLInputElement>('input[type="range"]')!,
      output: host.querySelector("output")!,
    };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
  });

  describe("Slider input", () => {
    test("steps with the keyboard and stays within its limits", async () => {
      const { input } = mount({ min: 0, max: 10, step: 2 } as Partial<SliderContract>);
      input.focus();
      await userEvent.keyboard("{End}{ArrowRight}");
      expect(input.value).toBe("10");
      await userEvent.keyboard("{ArrowLeft}{Home}{ArrowLeft}");
      expect(input.value).toBe("0");
    });

    test("meets the 24 by 24 CSS pixel target size", () => {
      expect(mount().input.getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
    });

    test.runIf(scripted)("reports each change and shows the value", async () => {
      const onValueChange = vi.fn();
      const { input, output } = mount({ defaultValue: 40, onValueChange });
      expect(output.textContent).toBe("40");
      input.focus();
      await userEvent.keyboard("{ArrowRight}{ArrowRight}");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([41, 42]);
      expect(output.textContent).toBe("42");
    });

    test.runIf(scripted)("stays as given while controlled", async () => {
      const onValueChange = vi.fn();
      const { input, output } = mount({ value: 30, onValueChange });
      input.focus();
      await userEvent.keyboard("{ArrowRight}");
      expect(onValueChange).toHaveBeenCalledWith(31, expect.anything());
      expect(input.value).toBe("30");
      expect(output.textContent).toBe("30");
    });

    test.runIf(scripted)("formats the shown and spoken value for the locale", () => {
      const { input, output } = mount({
        min: 0,
        max: 1,
        step: 0.05,
        defaultValue: 0.25,
        format: { style: "percent" },
        locale: "en-US",
      });
      expect(output.textContent).toBe("25%");
      expect(input.getAttribute("aria-valuetext")).toBe("25%");
    });

    test.runIf(scripted)("submits the plain number under its name", () => {
      const form = document.createElement("form");
      document.body.append(form);
      disposers.push(render({ label: "Volume", name: "volume", defaultValue: 70 }, form));
      expect(new FormData(form).get("volume")).toBe("70");
    });
  });
}
