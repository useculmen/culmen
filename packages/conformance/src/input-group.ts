import spec from "@culmen/core/specs/input-group";
import type { SpecProps } from "@culmen/core";
import axe from "axe-core";
import { describeField, type FieldContract, type Render } from "./field.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export interface InputGroupContract extends FieldContract, SpecProps<typeof spec> {
  start?: string;
  end?: string;
  name?: string;
  placeholder?: string;
  onValueChange?: (value: string) => void;
}

export function describeInputGroup(render: Render<InputGroupContract>, { scripted = true } = {}) {
  describeField(render, spec);

  const disposers: (() => void)[] = [];

  const mount = (props: Partial<InputGroupContract> = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 20rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ label: "Website", ...props }, host));
    return host.querySelector<HTMLInputElement>("[aria-labelledby]")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("InputGroup with addons in %s mode", (mode) => {
    test("passes axe", async () => {
      document.body.dataset.mode = mode;
      mount({ start: "https://", end: ".com", description: "Your public site." });
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("InputGroup input", () => {
    test("describes the input with its addons before the help text", () => {
      const input = mount({ start: "https://", end: ".com", description: "Your public site." });
      const describedBy = input.getAttribute("aria-describedby")!.split(" ");
      expect(describedBy.map((id) => document.getElementById(id)!.textContent)).toEqual([
        "https://",
        ".com",
        "Your public site.",
      ]);
    });

    test.runIf(scripted)("focuses the input when an addon is pressed", async () => {
      const input = mount({ start: "https://" });
      await userEvent.click(input.previousElementSibling!);
      expect(document.activeElement).toBe(input);
    });

    test("forwards native attributes to the input", () => {
      const input = mount({ name: "site", placeholder: "example" });
      expect(input.name).toBe("site");
      expect(input.placeholder).toBe("example");
    });

    test("meets the 24 by 24 CSS pixel target size at the smallest size", () => {
      expect(mount({ size: "sm" }).getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
    });

    test("keeps room to type in a row that does not stretch it", () => {
      const input = mount();
      const row = input.closest("body > *") as HTMLElement;
      row.style.cssText = "display: flex; align-items: start;";
      expect(input.getBoundingClientRect().width).toBeGreaterThan(100);
    });

    test.runIf(scripted)("reports each typed value", async () => {
      const onValueChange = vi.fn();
      await userEvent.type(mount({ onValueChange }), "ada");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["a", "ad", "ada"]);
    });

    test.runIf(server.browser === "chromium")(
      "keeps a visible boundary in forced colors",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const style = getComputedStyle(mount().parentElement!);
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
