import spec from "@culmen/core/specs/inline-edit";
import { expectNoAxeViolations, settle } from "./overlay.ts";
import { describeStatic, type StaticContract } from "./static.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export interface InlineEditContract extends StaticContract<typeof spec> {
  value?: string;
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
  defaultEditing?: boolean;
  validate?: (value: string) => string | undefined;
  onValueChange?: (value: string) => void;
  onEditingChange?: (editing: boolean) => void;
}

export type Render = (props: InlineEditContract, container: HTMLElement) => () => void;

const button = () => document.querySelector<HTMLButtonElement>(".culmen-inline-edit__value")!;
const input = () => document.querySelector<HTMLInputElement>(".culmen-inline-edit__input")!;
const icon = () => document.querySelector(".culmen-inline-edit__icon")!;
const described = (element: HTMLElement) =>
  document.getElementById(element.getAttribute("aria-describedby")!)!.textContent;

export function describeInlineEdit(render: Render, { scripted = true } = {}) {
  const mount = describeStatic(spec, render, { value: "Apollo" } as InlineEditContract);
  const mountOwn = (props: InlineEditContract = {}, host?: HTMLElement) =>
    mount({ value: undefined, defaultValue: "Apollo", ...props } as InlineEditContract, host);

  afterEach(() => commands.movePointerAway());

  describe("InlineEdit text", () => {
    test("is a button named by the text and described by what it edits", () => {
      mount();
      expect(button().textContent).toBe("Apollo");
      expect(described(button())).toBe("Edit project name");
    });

    test("takes the font of the text around it", () => {
      const host = document.createElement("h2");
      host.style.font = "700 30px serif";
      document.body.append(host);
      mount({}, host);
      const style = getComputedStyle(button());
      expect([style.fontSize, style.fontWeight, style.fontFamily]).toEqual([
        "30px",
        "700",
        "serif",
      ]);
    });

    test("meets the 24 by 24 CSS pixel target size", () => {
      mount({ value: "A" });
      const { width, height } = button().getBoundingClientRect();
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    });

    test.runIf(server.browser === "chromium")(
      "shows its pencil on hover and on keyboard focus",
      async () => {
        mount();
        await commands.movePointerAway();
        expect(getComputedStyle(icon()).opacity).toBe("0");
        await userEvent.hover(button());
        expect(getComputedStyle(icon()).opacity).toBe("1");
        await commands.movePointerAway();
        await userEvent.tab();
        expect(document.activeElement).toBe(button());
        expect(getComputedStyle(icon()).opacity).toBe("1");
      },
    );
  });

  describe.runIf(scripted)("InlineEdit editing", () => {
    test.each(["light", "dark"])("passes axe with an error in %s", async (mode) => {
      document.body.dataset.mode = mode;
      mountOwn({ required: true, defaultEditing: true });
      await userEvent.clear(input());
      await userEvent.keyboard("{Enter}");
      expect(input().getAttribute("aria-invalid")).toBe("true");
      expect(described(input())).toBe("Enter project name");
      await expectNoAxeViolations();
    });

    test("starts with the text selected, saves with Enter and returns focus", async () => {
      const onValueChange = vi.fn();
      mountOwn({ onValueChange });
      await userEvent.tab();
      await userEvent.keyboard("{Enter}");
      expect(document.activeElement).toBe(input());
      await userEvent.keyboard(" Atlas {Enter}");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["Atlas"]);
      expect(button().textContent).toBe("Atlas");
      expect(document.activeElement).toBe(button());
    });

    test("puts the old text back with Escape, which goes no further", async () => {
      const onValueChange = vi.fn();
      const onKeyDown = vi.fn();
      document.body.addEventListener("keydown", onKeyDown);
      mountOwn({ onValueChange });
      await userEvent.click(button());
      onKeyDown.mockClear();
      await userEvent.keyboard("{Escape}");
      document.body.removeEventListener("keydown", onKeyDown);
      expect(button().textContent).toBe("Apollo");
      expect(document.activeElement).toBe(button());
      expect(onValueChange).not.toHaveBeenCalled();
      expect(onKeyDown).not.toHaveBeenCalled();
    });

    test("saves once when the focus leaves, and lets it go", async () => {
      const onValueChange = vi.fn();
      mountOwn({ onValueChange });
      const next = document.body.appendChild(document.createElement("button"));
      await userEvent.click(button());
      await userEvent.keyboard("Atlas{Tab}");
      expect(onValueChange).toHaveBeenCalledTimes(1);
      expect(button().textContent).toBe("Atlas");
      expect(document.activeElement).toBe(next);
    });

    test("reports nothing when the text is the same", async () => {
      const onValueChange = vi.fn();
      mountOwn({ onValueChange });
      await userEvent.click(button());
      await userEvent.keyboard("Apollo{Enter}");
      expect(button().textContent).toBe("Apollo");
      expect(onValueChange).not.toHaveBeenCalled();
    });

    test("keeps refused text in the field with its error, also when the focus leaves", async () => {
      const onValueChange = vi.fn();
      mountOwn({
        onValueChange,
        validate: (name) => (name === "Budget" ? "That name is taken." : undefined),
      });
      await userEvent.click(button());
      await userEvent.keyboard("Budget{Tab}");
      expect(input().value).toBe("Budget");
      expect(described(input())).toBe("That name is taken.");
      await userEvent.click(input());
      await userEvent.keyboard("s{Enter}");
      expect(button().textContent).toBe("Budgets");
      expect(onValueChange).toHaveBeenCalledTimes(1);
    });

    test("shows the placeholder while there is no text", async () => {
      const root = mountOwn({ defaultValue: "", placeholder: "Add a name" });
      expect(button().textContent).toBe("Add a name");
      expect(root.hasAttribute("data-empty")).toBe(true);
      await userEvent.click(button());
      expect(input().value).toBe("");
      expect(input().placeholder).toBe("Add a name");
    });

    test("saves what a script writes into the field", async () => {
      mountOwn({ defaultEditing: true });
      await settle();
      input().value = "Atlas";
      input().dispatchEvent(new Event("change", { bubbles: true }));
      await expect.poll(() => button()?.textContent).toBe("Atlas");
    });
  });
}
