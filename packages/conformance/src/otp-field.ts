import spec from "@culmen/core/specs/otp-field";
import type { SpecProps } from "@culmen/core";
import { describeField, uiSdkContract, type FieldContract, type Render } from "./field.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export interface OtpFieldContract extends FieldContract, SpecProps<typeof spec> {
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  onComplete?: (value: string) => void;
}

const contract = uiSdkContract(new Set(["data-size"]), () => false);

export function describeOtpField(render: Render<OtpFieldContract>, { scripted = true } = {}) {
  describeField(render, spec, contract);

  const disposers: (() => void)[] = [];

  const mount = (props: Partial<OtpFieldContract> = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 24rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ label: "Verification code", ...props }, host));
    const input = host.querySelector<HTMLInputElement>("input")!;
    const slots = () =>
      [...host.querySelectorAll(".culmen-otp-field__slot")].map((slot) => slot.textContent);
    return { input, slots };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
  });

  describe("OtpField input", () => {
    test("asks the platform to fill a one-time code", () => {
      const { input } = mount();
      expect(input.getAttribute("autocomplete")).toBe("one-time-code");
      expect(input.inputMode).toBe("numeric");
      expect(input.maxLength).toBe(6);
    });

    test("meets the 24 by 24 CSS pixel target size at the smallest size", () => {
      const slot = mount({ size: "sm" }).input.parentElement!.querySelector(
        ".culmen-otp-field__slot",
      )!;
      const { width, height } = slot.getBoundingClientRect();
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    });

    test.runIf(scripted)("shows one character per box and ignores letters", async () => {
      const { input, slots } = mount();
      await userEvent.type(input, "1a2");
      expect(input.value).toBe("12");
      expect(slots()).toEqual(["1", "2", "", "", "", ""]);
    });

    test.runIf(scripted)("reports each change and the complete code", async () => {
      const onValueChange = vi.fn();
      const onComplete = vi.fn();
      const { input } = mount({ onValueChange, onComplete });
      await userEvent.type(input, "482913");
      expect(onValueChange).toHaveBeenLastCalledWith("482913", expect.anything());
      expect(onComplete).toHaveBeenCalledWith("482913");
    });

    test.runIf(scripted)("submits the code under its name", () => {
      const form = document.createElement("form");
      document.body.append(form);
      disposers.push(render({ label: "Code", name: "code", defaultValue: "123456" }, form));
      expect(new FormData(form).get("code")).toBe("123456");
    });

    test.runIf(server.browser === "chromium")(
      "keeps a visible boundary on each box in forced colors",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const slot = mount().input.parentElement!.querySelector(".culmen-otp-field__slot")!;
          const style = getComputedStyle(slot);
          expect(style.borderTopStyle).toBe("solid");
          expect(Number.parseFloat(style.borderTopWidth)).toBeGreaterThanOrEqual(1);
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });
}
