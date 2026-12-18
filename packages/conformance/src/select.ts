import spec from "@culmen/core/specs/select";
import type { SpecProps } from "@culmen/core";
import axe from "axe-core";
import { describeField, type FieldContract, type Render } from "./field.ts";
import type { Structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export const selectItems = [
  { value: "viewer", label: "Viewer" },
  { value: "editor", label: "Editor" },
  { value: "owner", label: "Owner", disabled: true },
  { value: "admin", label: "Admin" },
] as const;

export interface SelectContract extends FieldContract, SpecProps<typeof spec> {
  placeholder?: string;
  name?: string;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
}

const rootAttributes = new Set(["data-required", "data-disabled", "data-invalid"]);
const partAttributes = new Set(["data-size", "data-placeholder"]);

const kept = (node: Structure, root = true): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(
      ([name]) =>
        ["class", "id", "for", "role", "type", "disabled"].includes(name) ||
        name.startsWith("aria-") ||
        (root ? rootAttributes : partAttributes).has(name),
    ),
  ),
  children: node.children
    .filter((child) => child.tag !== "textarea")
    .map((child) => kept(child, false)),
});

const ids = (node: Structure): string[] => [
  ...(node.attributes.id === undefined ? [] : [node.attributes.id]),
  ...node.children.flatMap(ids),
];

const renumber = (node: Structure, order: Map<string, string>): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).map(([name, value]) => [
      name,
      value
        .split(" ")
        .map((token) => order.get(token) ?? token)
        .join(" "),
    ]),
  ),
  children: node.children.map((child) => renumber(child, order)),
});

const contract = (node: Structure) => {
  const filtered = kept(node);
  return renumber(filtered, new Map(ids(filtered).map((id, index) => [id, `#${index}`])));
};

const listbox = () => document.querySelector<HTMLElement>('[role="listbox"][data-open]');
const options = () => [...document.querySelectorAll<HTMLElement>('[role="option"]')];

export function describeSelect(render: Render<SelectContract>, { scripted = true } = {}) {
  describeField(render, spec, contract);

  const disposers: (() => void)[] = [];

  const mount = (props: Partial<SelectContract> = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 20rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ label: "Role", placeholder: "Choose a role", ...props }, host));
    return host.querySelector<HTMLButtonElement>('[role="combobox"]')!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe("Select trigger", () => {
    test.runIf(scripted)("shows the placeholder while nothing is chosen", () => {
      const trigger = mount();
      expect(trigger.textContent).toBe("Choose a role");
      expect(trigger.hasAttribute("data-placeholder")).toBe(true);
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
    });

    test("forwards native attributes to the trigger", () => {
      expect(mount({ title: "Role" } as Partial<SelectContract>).title).toBe("Role");
    });

    test("meets the 24 by 24 CSS pixel target size at the smallest size", () => {
      const { height } = mount({ size: "sm" }).getBoundingClientRect();
      expect(height).toBeGreaterThanOrEqual(24);
    });

    test.runIf(server.browser === "chromium")(
      "keeps a visible boundary in forced colors",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const style = getComputedStyle(mount());
          expect(style.borderTopStyle).toBe("solid");
          expect(Number.parseFloat(style.borderTopWidth)).toBeGreaterThanOrEqual(1);
          expect(style.borderTopColor).not.toBe("rgba(0, 0, 0, 0)");
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });

  describe.runIf(scripted)("Select list", () => {
    describe.each(["light", "dark"])("in %s mode", (mode) => {
      test("passes axe while open, with an option highlighted and one selected", async () => {
        document.body.dataset.mode = mode;
        mount({ defaultValue: "editor" }).focus();
        await userEvent.keyboard("{ArrowDown}");
        await userEvent.keyboard("{ArrowDown}");
        expect(listbox()).not.toBe(null);
        expect(document.querySelector("[data-highlighted]")).not.toBe(null);
        expect(document.querySelector("[data-selected]")).not.toBe(null);
        const { violations } = await axe.run(document.body);
        expect(violations.map((violation) => violation.id)).toEqual([]);
      });
    });

    test("opens with the keyboard, chooses with Enter and returns focus", async () => {
      const onValueChange = vi.fn();
      const trigger = mount({ onValueChange });
      trigger.focus();
      await userEvent.keyboard("{Enter}");
      expect(trigger.getAttribute("aria-expanded")).toBe("true");
      expect(trigger.hasAttribute("data-open")).toBe(true);
      expect(options().map((option) => option.textContent)).toEqual(
        selectItems.map((item) => item.label),
      );
      await userEvent.keyboard("{ArrowDown}{Enter}");
      expect(onValueChange).toHaveBeenLastCalledWith("editor");
      expect(trigger.textContent).toBe("Editor");
      expect(listbox()).toBe(null);
      expect(document.activeElement).toBe(trigger);
    });

    test("skips disabled options", async () => {
      const onValueChange = vi.fn();
      const trigger = mount({ defaultValue: "editor", onValueChange });
      trigger.focus();
      await userEvent.keyboard("{Enter}{ArrowDown}{Enter}");
      expect(onValueChange).toHaveBeenLastCalledWith("admin");
    });

    test("closes with Escape without choosing", async () => {
      const onValueChange = vi.fn();
      const trigger = mount({ onValueChange });
      trigger.focus();
      await userEvent.keyboard("{Enter}{ArrowDown}{Escape}");
      expect(listbox()).toBe(null);
      expect(onValueChange).not.toHaveBeenCalled();
      expect(trigger.textContent).toBe("Choose a role");
    });

    test("chooses by pointer", async () => {
      const trigger = mount();
      await userEvent.click(trigger);
      await userEvent.click(options()[3]!);
      expect(trigger.textContent).toBe("Admin");
    });

    test("stays as given while controlled", async () => {
      const onValueChange = vi.fn();
      const trigger = mount({ value: "viewer", onValueChange });
      await userEvent.click(trigger);
      await userEvent.click(options()[1]!);
      expect(onValueChange).toHaveBeenCalledWith("editor");
      expect(trigger.textContent).toBe("Viewer");
    });

    test("submits its value under its name and blocks submission when required and empty", async () => {
      const form = document.createElement("form");
      const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
      form.addEventListener("submit", onSubmit);
      document.body.append(form);
      disposers.push(render({ label: "Role", name: "role", required: true }, form));
      expect(form.checkValidity()).toBe(false);
      await userEvent.click(form.querySelector('[role="combobox"]')!);
      await userEvent.click(options()[0]!);
      expect(new FormData(form).get("role")).toBe("viewer");
      expect(form.checkValidity()).toBe(true);
    });
  });
}
