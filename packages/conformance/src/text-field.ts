import textFieldSpec from "@culmen/core/specs/text-field";
import type { ComponentSpec, SpecProps } from "@culmen/core";
import { describeField, type FieldContract, type Render } from "./field.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export interface TextFieldContract extends FieldContract, SpecProps<typeof textFieldSpec> {
  name?: string;
  placeholder?: string;
  onValueChange?: (value: string) => void;
}

export function describeTextField(
  render: Render<TextFieldContract>,
  { scripted = true, spec = textFieldSpec as ComponentSpec } = {},
) {
  describeField(render, spec);

  const disposers: (() => void)[] = [];

  const mount = (props: TextFieldContract) => {
    const host = document.createElement("main");
    host.style.background = "var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(props, host));
    return host.querySelector<HTMLInputElement>("[aria-labelledby]")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
  });

  describe(`${spec.name} input`, () => {
    test.runIf(scripted)("reports each typed value", async () => {
      const onValueChange = vi.fn();
      await userEvent.type(mount({ label: "Name", onValueChange }), "Ada");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["A", "Ad", "Ada"]);
    });

    test("forwards native attributes to the input", () => {
      const input = mount({ label: "Name", name: "full-name", placeholder: "Ada Lovelace" });
      expect(input.name).toBe("full-name");
      expect(input.placeholder).toBe("Ada Lovelace");
    });

    test("meets the 24 by 24 CSS pixel target size at the smallest size", () => {
      const { height } = mount({ label: "Name", size: "sm" }).getBoundingClientRect();
      expect(height).toBeGreaterThanOrEqual(24);
    });

    test.runIf(server.browser === "chromium")(
      "keeps a visible boundary in forced colors",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const style = getComputedStyle(mount({ label: "Name" }));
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
