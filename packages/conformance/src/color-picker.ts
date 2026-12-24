import spec from "@culmen/core/specs/color-picker";
import type { SpecProps } from "@culmen/core";
import { describeField, uiSdkContract, type FieldContract, type Render } from "./field.ts";
import { animationsDone, expectNoAxeViolations } from "./overlay.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

export interface ColorPickerContract extends FieldContract, SpecProps<typeof spec> {
  name?: string;
  alpha?: boolean;
  presets?: readonly string[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: { cancel: () => void }) => void;
}

const contract = uiSdkContract(new Set(["data-size"]), () => false);

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');
const slider = (name: string) => document.querySelector<HTMLElement>(`[aria-label="${name}"]`)!;

export function describeColorPicker(render: Render<ColorPickerContract>, { scripted = true } = {}) {
  describeField(render, spec, contract);

  const disposers: (() => void)[] = [];

  const mount = (props: Partial<ColorPickerContract> = {}, tag = "main") => {
    const host = document.createElement(tag);
    host.style.cssText = "inline-size: 20rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ label: "Brand color", ...props }, host));
    return {
      host,
      input: host.querySelector<HTMLInputElement>(".culmen-color-picker__input")!,
      trigger: host.querySelector<HTMLButtonElement>(".culmen-color-picker__trigger")!,
    };
  };

  const open = async (props: Partial<ColorPickerContract> = {}) => {
    const mounted = mount({ defaultValue: "#0ea5e9", ...props });
    await userEvent.click(mounted.trigger);
    await expect.poll(dialog).not.toBe(null);
    await animationsDone();
    return mounted;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe("ColorPicker field", () => {
    test("meets the 24 by 24 CSS pixel target size at the smallest size", () => {
      const { width, height } = mount({ size: "sm" }).trigger.getBoundingClientRect();
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    });
  });

  describe.runIf(scripted)("ColorPicker text", () => {
    test.each([
      ["rebeccapurple", "#663399"],
      ["0EA5E9", "#0ea5e9"],
      ["rgb(255 0 0 / 50%)", "#ff0000"],
      ["", ""],
      ["var(--x)", "#123456"],
      ["not a color", "#123456"],
    ])("reads %j as %j", async (text, value) => {
      const onValueChange = vi.fn();
      const { input } = mount({ defaultValue: "#123456", onValueChange });
      await userEvent.clear(input);
      if (text !== "") await userEvent.type(input, text);
      await userEvent.tab();
      expect(input.value).toBe(value);
      expect(onValueChange.mock.calls.map(([next]) => next)).toEqual(
        value === "#123456" ? [] : [value],
      );
    });

    test("keeps how see-through a color is with alpha", async () => {
      const { input } = mount({ alpha: true });
      await userEvent.type(input, "rgb(255 0 0 / 50%){Enter}");
      expect(input.value).toBe("#ff000080");
    });

    test("puts the value back with Escape and when the app refuses or controls it", async () => {
      const { input } = mount({ defaultValue: "#123456" });
      await userEvent.fill(input, "red");
      await userEvent.keyboard("{Escape}");
      expect(input.value).toBe("#123456");
      const controlled = mount({ value: "#123456" }).input;
      await userEvent.fill(controlled, "red");
      await userEvent.tab();
      expect(controlled.value).toBe("#123456");
    });

    test("submits the color, blocks an empty required field and resets", async () => {
      const { host, input } = mount({ name: "brand", required: true }, "form");
      const form = host as unknown as HTMLFormElement;
      expect(form.checkValidity()).toBe(false);
      await userEvent.fill(input, "red");
      await userEvent.tab();
      expect(new FormData(form).get("brand")).toBe("#ff0000");
      form.reset();
      await expect.poll(() => input.value).toBe("");
    });
  });

  describe.runIf(scripted)("ColorPicker popup", () => {
    test.each(["light", "dark"])("passes axe open in %s", async (mode) => {
      document.body.dataset.mode = mode;
      await open({ alpha: true, presets: ["#ef4444", "#22c55e"] });
      await expectNoAxeViolations();
    });

    test("centers each thumb on its color", async () => {
      await open({ defaultValue: "#ff0000" });
      const thumbs = document.querySelectorAll<HTMLElement>(".culmen-color-picker__thumb");
      const offsets = [
        [1, 0],
        [0, 0.5],
      ].flatMap(([across, down], index) => {
        const thumb = thumbs[index]!.getBoundingClientRect();
        const track = thumbs[index]!.parentElement!.getBoundingClientRect();
        return [
          thumb.x + thumb.width / 2 - (track.x + track.width * across!),
          thumb.y + thumb.height / 2 - (track.y + track.height * down!),
        ].map(Math.abs);
      });
      expect(Math.max(...offsets)).toBeLessThan(1);
    });

    test("moves the hue by keyboard and shows it in the text", async () => {
      const onValueChange = vi.fn();
      const { input, trigger } = await open({ defaultValue: "#ff0000", onValueChange });
      expect(trigger.getAttribute("aria-expanded")).toBe("true");
      expect(dialog()!.contains(document.activeElement)).toBe(true);
      slider("Hue").focus();
      await userEvent.keyboard("{ArrowRight}");
      expect(input.value).toMatch(/^#ff0[1-9a-f]00$/);
      expect(onValueChange).toHaveBeenLastCalledWith(input.value, expect.anything());
      await userEvent.keyboard("{Escape}");
      await expect.poll(dialog).toBe(null);
      expect(document.activeElement).toBe(trigger);
    });

    test("picks a preset and closes from the swatch", async () => {
      const { input, trigger } = await open({ presets: ["#ef4444", "#22c55e"] });
      await userEvent.click(document.querySelectorAll(".culmen-color-picker__preset")[1]!);
      expect(input.value).toBe("#22c55e");
      await userEvent.click(trigger);
      await expect.poll(dialog).toBe(null);
    });

    test("keeps the color when the app refuses the change", async () => {
      const { input } = await open({ onValueChange: (_, details) => details.cancel() });
      slider("Hue").focus();
      await userEvent.keyboard("{ArrowRight}");
      expect(input.value).toBe("#0ea5e9");
    });
  });
}
