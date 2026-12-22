import spec from "@culmen/core/specs/password-field";
import type { SpecProps } from "@culmen/core";
import { describeField, uiSdkContract, type FieldContract, type Render } from "./field.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export interface PasswordFieldContract extends FieldContract, SpecProps<typeof spec> {
  name?: string;
  autocomplete?: string;
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  visible?: boolean;
  onVisibleChange?: (visible: boolean) => void;
}

const contract = uiSdkContract(new Set(["data-size", "data-icon"]), () => false);

export function describePasswordField(
  render: Render<PasswordFieldContract>,
  { scripted = true } = {},
) {
  describeField(render, spec, contract);

  const disposers: (() => void)[] = [];

  const mount = (props: Partial<PasswordFieldContract> = {}) => {
    const form = document.createElement("form");
    form.style.background = "var(--culmen-color-bg-canvas)";
    form.addEventListener("submit", (event) => event.preventDefault());
    document.body.append(form);
    disposers.push(render({ label: "Password", ...props }, form));
    return {
      form,
      input: form.querySelector<HTMLInputElement>(".culmen-password-field__input")!,
      toggle: form.querySelector<HTMLButtonElement>(".culmen-password-field__toggle")!,
    };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
  });

  describe("PasswordField input", () => {
    test("hides the password and says so on the button", () => {
      const { input, toggle } = mount();
      expect(input.type).toBe("password");
      expect(toggle.getAttribute("aria-label")).toBe("Show password");
      expect(toggle.getAttribute("aria-pressed")).toBe("false");
    });

    test("forwards native attributes to the input", () => {
      const { input } = mount({
        name: "secret",
        autocomplete: "new-password",
        placeholder: "Long",
      });
      expect(input.name).toBe("secret");
      expect(input.getAttribute("autocomplete")).toBe("new-password");
      expect(input.placeholder).toBe("Long");
    });

    test("meets the 24 by 24 CSS pixel target size at the smallest size", () => {
      const { input, toggle } = mount({ size: "sm" });
      for (const element of [input, toggle]) {
        const { width, height } = element.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });

    test.runIf(scripted)("shows and hides the password without losing it", async () => {
      const { input, toggle } = mount({ defaultValue: "correct horse" });
      await userEvent.click(toggle);
      expect([input.type, input.value]).toEqual(["text", "correct horse"]);
      expect(toggle.getAttribute("aria-pressed")).toBe("true");
      await userEvent.click(toggle);
      expect([input.type, input.value]).toEqual(["password", "correct horse"]);
    });

    test.runIf(scripted)("shows and hides the password from the keyboard", async () => {
      const { input, toggle } = mount({ defaultValue: "correct horse" });
      input.focus();
      await userEvent.keyboard("{Tab}");
      expect(document.activeElement).toBe(toggle);
      await userEvent.keyboard(" ");
      expect(input.type).toBe("text");
      await userEvent.keyboard("{Enter}");
      expect(input.type).toBe("password");
    });

    test.runIf(scripted)("leaves showing the password to the app while controlled", async () => {
      const onVisibleChange = vi.fn();
      const { input, toggle } = mount({ visible: false, onVisibleChange });
      await userEvent.click(toggle);
      expect(onVisibleChange).toHaveBeenCalledExactlyOnceWith(true, expect.anything());
      expect(input.type).toBe("password");
    });

    test.runIf(scripted)("hides the password when the form is sent", async () => {
      const { form, input, toggle } = mount({ defaultValue: "correct horse" });
      await userEvent.click(toggle);
      form.requestSubmit();
      await vi.waitFor(() => expect(input.type).toBe("password"));
    });

    test.runIf(scripted)("reports each typed value", async () => {
      const onValueChange = vi.fn();
      await userEvent.type(mount({ onValueChange }).input, "abc");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["a", "ab", "abc"]);
    });

    test.runIf(scripted)("stays as given while controlled", async () => {
      const onValueChange = vi.fn();
      const { input } = mount({ value: "a", onValueChange });
      await userEvent.type(input, "b");
      expect(onValueChange).toHaveBeenCalledWith("ab", expect.anything());
      expect(input.value).toBe("a");
    });

    test.runIf(server.browser === "chromium")(
      "keeps a visible boundary in forced colors",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const style = getComputedStyle(
            mount().input.closest<HTMLElement>(".culmen-password-field")!,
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
