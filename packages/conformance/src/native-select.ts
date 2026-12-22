import spec from "@culmen/core/specs/native-select";
import type { SpecProps } from "@culmen/core";
import { describeField, type FieldContract, type Render } from "./field.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export const nativeSelectItems = [
  { value: "viewer", label: "Viewer" },
  { value: "editor", label: "Editor" },
  { value: "owner", label: "Owner", disabled: true },
  { value: "admin", label: "Admin" },
] as const;

export interface NativeSelectContract extends FieldContract, SpecProps<typeof spec> {
  name?: string;
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

export function describeNativeSelect(
  render: Render<NativeSelectContract>,
  { scripted = true } = {},
) {
  describeField(render, spec);

  const disposers: (() => void)[] = [];

  const mount = (props: Partial<NativeSelectContract> = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 20rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ label: "Role", ...props }, host));
    return host.querySelector("select")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
  });

  describe("NativeSelect control", () => {
    test("chooses with the keyboard and skips disabled options", async () => {
      const select = mount({ placeholder: "Choose a role" });
      expect(select.value).toBe("");
      select.focus();
      await userEvent.selectOptions(select, "editor");
      await userEvent.keyboard("{ArrowDown}");
      expect(select.value).toBe("admin");
    });

    test("shows the first option without a placeholder", () => {
      expect(mount().value).toBe("viewer");
    });

    test("blocks submission while required and on the placeholder", () => {
      const form = document.createElement("form");
      document.body.append(form);
      disposers.push(
        render({ label: "Role", name: "role", placeholder: "Choose", required: true }, form),
      );
      expect(form.checkValidity()).toBe(false);
      form.querySelector("select")!.value = "viewer";
      expect(form.checkValidity()).toBe(true);
      expect(new FormData(form).get("role")).toBe("viewer");
    });

    test("meets the 24 by 24 CSS pixel target size at the smallest size", () => {
      expect(mount({ size: "sm" }).getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
    });

    test.runIf(scripted)("reports each change and starts from defaultValue", async () => {
      const onValueChange = vi.fn();
      const select = mount({ defaultValue: "viewer", onValueChange });
      expect(select.value).toBe("viewer");
      await userEvent.selectOptions(select, "admin");
      expect(onValueChange).toHaveBeenCalledWith("admin", expect.anything());
    });

    test.runIf(scripted)("stays as given while controlled", async () => {
      const onValueChange = vi.fn();
      const select = mount({ value: "viewer", onValueChange });
      await userEvent.selectOptions(select, "admin");
      expect(onValueChange).toHaveBeenCalledWith("admin", expect.anything());
      expect(select.value).toBe("viewer");
    });

    test.runIf(server.browser === "chromium")(
      "keeps a visible boundary in forced colors",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const style = getComputedStyle(mount());
          expect(style.borderTopStyle).toBe("solid");
          expect(Number.parseFloat(style.borderTopWidth)).toBeGreaterThanOrEqual(1);
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });
}
