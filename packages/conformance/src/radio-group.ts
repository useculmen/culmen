import spec from "@culmen/core/specs/radio-group";
import type { SpecProps } from "@culmen/core";
import { describe, expect, test } from "vitest";
import { commands, server } from "vitest/browser";
import { describeRadios, type RadioContract, type RadioRender } from "./radios.ts";

export { radioItems as radioGroupItems } from "./radios.ts";

export type Render = RadioRender<RadioContract & SpecProps<typeof spec>>;

export function describeRadioGroup(render: Render, options: { scripted?: boolean } = {}) {
  const mount = describeRadios(spec, render, options);

  describe("RadioGroup in forced colors", () => {
    test.runIf(server.browser === "chromium")(
      "keeps a visible boundary and tells checked from unchecked",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const [unchecked, checked] = mount().inputs;
          checked!.click();
          const style = getComputedStyle(unchecked!);
          expect(style.borderTopStyle).toBe("solid");
          expect(Number.parseFloat(style.borderTopWidth)).toBeGreaterThanOrEqual(1);
          expect(style.borderTopColor).not.toBe(style.backgroundColor);
          expect(getComputedStyle(checked!).borderTopColor).not.toBe(style.borderTopColor);
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });
}
