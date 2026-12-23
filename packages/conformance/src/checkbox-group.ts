import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/checkbox-group";
import { propCases, type ChangeDetails, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

export const checkboxGroupItems = [
  { value: "email", label: "Email" },
  { value: "sms", label: "Text message" },
  { value: "phone", label: "Phone", disabled: true },
] as const;

export interface CheckboxGroupContract extends SpecProps<typeof spec> {
  class?: string;
  label: string;
  description?: string;
  error?: string;
  name?: string;
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[], details: ChangeDetails) => void;
}

export type Render = (props: CheckboxGroupContract, container: HTMLElement) => () => void;

const label = "Reach me by";
const description = "You can change it later.";
const error = "Choose at least one.";

const cases = (base: Partial<CheckboxGroupContract>) =>
  [{}, ...propCases(spec)].map((props) => [JSON.stringify(props), { ...base, ...props }] as const);

const text = (ids: string) => ids.split(" ").map((id) => document.getElementById(id)!.textContent);

export function describeCheckboxGroup(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: Partial<CheckboxGroupContract> = {}) => {
    const host = document.createElement("main");
    host.style.background = "var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ label, name: "channel", ...props }, host));
    const root = host.firstElementChild as HTMLFieldSetElement;
    return { root, inputs: [...root.querySelectorAll("input")] };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("CheckboxGroup in %s mode", (mode) => {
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

  describe("CheckboxGroup spec conformance", () => {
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
      const { root } = mount({ card: true, required: true, disabled: true, invalid: true });
      for (const attribute of spec.dataAttributes) expect(root.hasAttribute(attribute)).toBe(true);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount().root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("CheckboxGroup behavior", () => {
    test("names the group with its label and describes it with help text, then the error", () => {
      const { root } = mount({ description, error });
      expect(text(root.getAttribute("aria-labelledby")!)).toEqual([label]);
      expect(text(root.getAttribute("aria-describedby")!)).toEqual([description, error]);
    });

    test("references no help text or error that is not shown", () => {
      expect(mount().root.hasAttribute("aria-describedby")).toBe(false);
    });

    test("turns several options on and skips disabled ones", async () => {
      const { inputs } = mount();
      await userEvent.click(inputs[0]!.labels![0]!);
      await userEvent.keyboard("{Tab} ");
      expect(inputs.map((input) => input.checked)).toEqual([true, true, false]);
      await userEvent.keyboard("{Tab}");
      expect(document.activeElement).not.toBe(inputs[2]);
    });

    test("disables every checkbox when the group is disabled", () => {
      expect(mount({ disabled: true }).inputs.every((input) => input.matches(":disabled"))).toBe(
        true,
      );
    });

    test("gives every checkbox the group name and forwards class to the root", () => {
      const { root, inputs } = mount({ class: "app-channel" });
      expect(root.classList.contains("app-channel")).toBe(true);
      expect(inputs.map((input) => input.name)).toEqual(["channel", "channel", "channel"]);
    });

    test.runIf(scripted)("asks for one option when required, and submits all of them", async () => {
      const form = document.createElement("form");
      document.body.append(form);
      disposers.push(render({ label, name: "channel", required: true }, form));
      const inputs = [...form.querySelectorAll("input")];
      expect(form.checkValidity()).toBe(false);
      await userEvent.click(inputs[1]!);
      await expect.poll(() => form.checkValidity()).toBe(true);
      await userEvent.click(inputs[0]!);
      expect(new FormData(form).getAll("channel")).toEqual(["email", "sms"]);
      form.reset();
      await expect.poll(() => form.checkValidity()).toBe(false);
    });

    test.runIf(scripted)("reports the values that are on after each change", async () => {
      const onValueChange = vi.fn();
      const { inputs } = mount({ onValueChange, defaultValue: ["sms"] });
      expect(inputs[1]!.checked).toBe(true);
      await userEvent.click(inputs[0]!);
      await userEvent.click(inputs[1]!);
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([
        ["sms", "email"],
        ["email"],
      ]);
    });

    test.runIf(scripted)("stays as given while controlled", async () => {
      const onValueChange = vi.fn();
      const { inputs } = mount({ value: ["email"], onValueChange });
      await userEvent.click(inputs[1]!);
      expect(onValueChange).toHaveBeenCalledWith(["email", "sms"], expect.anything());
      expect(inputs.map((input) => input.checked)).toEqual([true, false, false]);
    });

    test.runIf(scripted)("keeps a required group required when the change is refused", async () => {
      const { inputs } = mount({
        required: true,
        onValueChange: (_, details) => details.cancel(),
      });
      await userEvent.click(inputs[0]!);
      expect(inputs.map((input) => input.checked)).toEqual([false, false, false]);
      await expect.poll(() => inputs[0]!.required).toBe(true);
    });

    test("meets the 24 by 24 CSS pixel target size", () => {
      for (const input of mount().inputs) {
        const { width, height } = input.labels![0]!.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });
  });
}
