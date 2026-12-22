import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/radio-group";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export const radioGroupItems = [
  { value: "free", label: "Free" },
  { value: "pro", label: "Pro" },
  { value: "enterprise", label: "Enterprise", disabled: true },
] as const;

export interface RadioGroupContract extends SpecProps<typeof spec> {
  class?: string;
  label: string;
  description?: string;
  error?: string;
  name?: string;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
}

export type Render = (props: RadioGroupContract, container: HTMLElement) => () => void;

const label = "Plan";
const description = "You can change it later.";
const error = "Choose a plan.";

const cases = (base: Partial<RadioGroupContract>) =>
  [{}, ...propCases(spec)].map((props) => [JSON.stringify(props), { ...base, ...props }] as const);

const text = (ids: string) => ids.split(" ").map((id) => document.getElementById(id)!.textContent);

export function describeRadioGroup(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: Partial<RadioGroupContract> = {}) => {
    const host = document.createElement("main");
    host.style.background = "var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ label, name: "plan", ...props }, host));
    const root = host.firstElementChild as HTMLFieldSetElement;
    return { root, inputs: [...root.querySelectorAll("input")] };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("RadioGroup in %s mode", (mode) => {
    test.each(cases({ description, error }))(
      "%s passes axe, empty and checked",
      async (_, props) => {
        document.body.dataset.mode = mode;
        const { inputs } = mount(props);
        const before = await axe.run(document.body);
        inputs[1]!.click();
        const after = await axe.run(document.body);
        expect([...before.violations, ...after.violations].map(({ id }) => id)).toEqual([]);
      },
    );
  });

  describe("RadioGroup spec conformance", () => {
    test.each([...cases({}), ...cases({ description }), ...cases({ description, error })])(
      "renders the markup in the spec with %s",
      (_, props) => {
        const { root } = mount(props);
        const expected = document.createElement("div");
        disposers.push(renderMarkup(spec)({ label, ...props }, expected));
        expect(structure(root)).toEqual(structure(expected.firstElementChild!));
      },
    );

    test("exposes every documented data attribute", () => {
      const { root } = mount({ required: true, disabled: true, invalid: true });
      for (const attribute of spec.dataAttributes) expect(root.hasAttribute(attribute)).toBe(true);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount().inputs[0]!);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("RadioGroup behavior", () => {
    test("names the group with its label and describes it with help text, then the error", () => {
      const { root } = mount({ description, error });
      expect(text(root.getAttribute("aria-labelledby")!)).toEqual([label]);
      expect(text(root.getAttribute("aria-describedby")!)).toEqual([description, error]);
    });

    test("references no help text or error that is not shown", () => {
      expect(mount().root.hasAttribute("aria-describedby")).toBe(false);
    });

    test("moves the check with arrow keys and skips disabled radios", async () => {
      const { inputs } = mount();
      await userEvent.click(inputs[0]!.labels![0]!);
      await userEvent.keyboard("{ArrowDown}");
      expect(inputs.map((input) => input.checked)).toEqual([false, true, false]);
      await userEvent.keyboard("{ArrowDown}");
      expect(inputs[2]!.checked).toBe(false);
    });

    test("disables every radio when the group is disabled", () => {
      expect(mount({ disabled: true }).inputs.every((input) => input.matches(":disabled"))).toBe(
        true,
      );
    });

    test("gives every radio the group name and forwards class to the root", () => {
      const { root, inputs } = mount({ class: "app-plan" });
      expect(root.classList.contains("app-plan")).toBe(true);
      expect(inputs.map((input) => input.name)).toEqual(["plan", "plan", "plan"]);
    });

    test("submits the checked value and blocks submission when required and empty", async () => {
      const form = document.createElement("form");
      document.body.append(form);
      disposers.push(render({ label, name: "plan", required: true }, form));
      const inputs = [...form.querySelectorAll("input")];
      expect(form.checkValidity()).toBe(false);
      expect(inputs[0]!.validity.valueMissing).toBe(true);
      await userEvent.click(inputs[1]!);
      expect(form.checkValidity()).toBe(true);
      expect(new FormData(form).get("plan")).toBe("pro");
    });

    test.runIf(scripted)("reports each change", async () => {
      const onValueChange = vi.fn();
      const { inputs } = mount({ onValueChange });
      await userEvent.click(inputs[1]!);
      await userEvent.click(inputs[0]!);
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["pro", "free"]);
    });

    test.runIf(scripted)("stays as given while controlled", async () => {
      const onValueChange = vi.fn();
      const { inputs } = mount({ value: "free", onValueChange });
      await userEvent.click(inputs[1]!);
      expect(onValueChange).toHaveBeenCalledWith("pro", expect.anything());
      expect(inputs.map((input) => input.checked)).toEqual([true, false, false]);
    });

    test.runIf(scripted)("starts checked from defaultValue", () => {
      expect(mount({ defaultValue: "pro" }).inputs[1]!.checked).toBe(true);
    });

    test("meets the 24 by 24 CSS pixel target size", () => {
      for (const input of mount().inputs) {
        const { width, height } = input.labels![0]!.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });
  });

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
