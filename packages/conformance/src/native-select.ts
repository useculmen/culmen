import spec from "@culmen/core/specs/native-select";
import type { SpecProps } from "@culmen/core";
import { describeField, type FieldContract, type Render } from "./field.ts";
import { pressNextChoice } from "./next-choice.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export const nativeSelectItems = [
  { value: "viewer", label: "Viewer" },
  { value: "editor", label: "Editor" },
  { value: "owner", label: "Owner", disabled: true },
  { value: "admin", label: "Admin" },
] as const;

const canStyle = CSS.supports("appearance", "base-select");
const canOpen = "showPicker" in HTMLSelectElement.prototype;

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
      await userEvent.selectOptions(select, "editor");
      if (scripted || canOpen || !canStyle) await pressNextChoice(select);
      else {
        select.focus();
        await userEvent.keyboard("{Enter}{ArrowDown}{Enter}");
      }
      expect(select.value).toBe("admin");
    });

    test.runIf(scripted && canStyle)(
      "chooses with the arrow keys where a script cannot open the list",
      async () => {
        const { prototype } = HTMLSelectElement;
        const showPicker = Object.getOwnPropertyDescriptor(prototype, "showPicker");
        if (showPicker) Reflect.deleteProperty(prototype, "showPicker");
        try {
          const onValueChange = vi.fn();
          const select = mount({ placeholder: "Choose a role", onValueChange });
          select.focus();
          await userEvent.keyboard("{ArrowUp}");
          expect(onValueChange).not.toHaveBeenCalled();
          await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}");
          expect(select.value).toBe("admin");
          await userEvent.keyboard("{ArrowUp}");
          expect(select.matches(":open")).toBe(false);
          expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([
            "viewer",
            "editor",
            "admin",
            "editor",
          ]);
        } finally {
          if (showPicker) Object.defineProperty(prototype, "showPicker", showPicker);
        }
      },
    );

    test.runIf(canStyle)("opens its own list below the control, at least as wide", async () => {
      const select = mount({ placeholder: "Choose a role" });
      await userEvent.click(select);
      expect(select.matches(":open")).toBe(true);
      const near = select.getBoundingClientRect();
      const shown = [...select.options].filter((option) => option.checkVisibility());
      expect(shown.map(({ label }) => label)).toEqual(nativeSelectItems.map(({ label }) => label));
      for (const option of shown) {
        const { top, height } = option.getBoundingClientRect();
        expect(top).toBeGreaterThan(near.bottom);
        expect(height).toBeGreaterThanOrEqual(24);
      }
      expect(getComputedStyle(select, "::picker(select)").inlineSize).toBe(`${near.width}px`);
      await userEvent.click(shown[1]!);
      expect(select.value).toBe("editor");
    });

    test.runIf(scripted && canStyle)("keeps the keys of its open list from the page", async () => {
      const heard = vi.fn();
      const listening = new AbortController();
      document.addEventListener("keydown", ({ key }) => heard(key), {
        signal: listening.signal,
      });
      const select = mount();
      await userEvent.click(select);
      await userEvent.keyboard("a");
      await userEvent.keyboard("{Enter}");
      expect(select.value).toBe("admin");
      await userEvent.click(select);
      await userEvent.keyboard("{Escape}");
      expect(select.matches(":open")).toBe(false);
      expect(heard).not.toHaveBeenCalled();
      await userEvent.keyboard("{Escape}");
      expect(heard).toHaveBeenCalledExactlyOnceWith("Escape");
      listening.abort();
    });

    test("stays as wide as its longest choice", () => {
      const select = mount();
      const { parentElement: control } = select;
      control!.style.inlineSize = "max-content";
      const widths = [...select.options].map((_, index) => {
        select.selectedIndex = index;
        return select.getBoundingClientRect().width;
      });
      expect(new Set(widths).size).toBe(1);
      select.style.appearance = "none";
      select.style.contain = "none";
      control!.removeAttribute("data-choices");
      expect(Math.abs(select.getBoundingClientRect().width - widths[0]!)).toBeLessThan(2.1);
    });

    test("keeps a long choice on one line inside the control", () => {
      const select = mount();
      select.style.inlineSize = "8rem";
      select.options[0]!.textContent = "Can view everything but not change it";
      expect(select.scrollHeight).toBeLessThanOrEqual(select.clientHeight);
      expect(getComputedStyle(select).overflowX).not.toBe("visible");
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
