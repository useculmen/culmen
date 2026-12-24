import spec from "@culmen/core/specs/tags-input";
import type { SpecProps } from "@culmen/core";
import { describeField, uiSdkContract, type FieldContract, type Render } from "./field.ts";
import { expectNoAxeViolations } from "./overlay.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

export interface TagsInputContract extends FieldContract, SpecProps<typeof spec> {
  placeholder?: string;
  name?: string;
  max?: number;
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[], details: { cancel: () => void }) => void;
}

const contract = uiSdkContract(new Set(["data-size", "data-multiple"]), () => false);

const tags = () =>
  [...document.querySelectorAll(".culmen-combobox__chip-label")].map((tag) => tag.textContent);
const removeButton = (tag: string) =>
  document.querySelector<HTMLButtonElement>(`[aria-label="Remove ${tag}"]`)!;
const status = () => document.querySelector('[role="status"]')!.textContent;

export function describeTagsInput(render: Render<TagsInputContract>, { scripted = true } = {}) {
  describeField(render, spec, contract);

  const disposers: (() => void)[] = [];

  const mount = (props: Partial<TagsInputContract> = {}, tag = "main") => {
    const host = document.createElement(tag);
    host.style.cssText = "inline-size: 20rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ label: "Keywords", ...props }, host));
    return { host, input: host.querySelector<HTMLInputElement>(".culmen-combobox__input")! };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.runIf(scripted)("TagsInput tags", () => {
    test.each(["light", "dark"])("passes axe with tags in %s", async (mode) => {
      document.body.dataset.mode = mode;
      mount({ defaultValue: ["css", "a11y"], required: true });
      await expectNoAxeViolations();
    });

    test("adds a tag with Enter, a comma and leaving the field", async () => {
      const onValueChange = vi.fn();
      const { input } = mount({ onValueChange });
      await userEvent.type(input, "css{Enter}a11y,forms");
      expect(tags()).toEqual(["css", "a11y"]);
      expect(status()).toBe("Added a11y");
      await userEvent.tab();
      expect(tags()).toEqual(["css", "a11y", "forms"]);
      expect(input.value).toBe("");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([
        ["css"],
        ["css", "a11y"],
        ["css", "a11y", "forms"],
      ]);
    });

    test("splits pasted text and skips what is already there", async () => {
      const { input } = mount({ defaultValue: ["css"] });
      const clipboardData = new DataTransfer();
      clipboardData.setData("text/plain", "CSS\na11y\tforms, tokens");
      input.focus();
      const paste = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
      Object.defineProperty(paste, "clipboardData", { value: clipboardData });
      input.dispatchEvent(paste);
      await expect.poll(tags).toEqual(["css", "a11y", "forms", "tokens"]);
      await userEvent.type(input, "Forms{Enter}");
      expect(status()).toBe("Forms is already in the list");
      expect(input.value).toBe("");
    });

    test("removes the last tag with Backspace and a tag with its named button", async () => {
      const { input } = mount({ defaultValue: ["css", "a11y", "forms"] });
      await userEvent.click(input);
      await userEvent.keyboard("{Backspace}");
      expect(tags()).toEqual(["css", "a11y"]);
      expect(document.activeElement).toBe(input);
      const button = removeButton("css");
      const { width, height } = button.getBoundingClientRect();
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      await userEvent.click(button);
      expect(tags()).toEqual(["a11y"]);
      expect(status()).toBe("Removed css");
    });

    test("reaches the tags with the arrow keys and keeps focus beside a removed one", async () => {
      const { input } = mount({ defaultValue: ["css", "a11y", "forms"] });
      await userEvent.click(input);
      await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
      expect(document.activeElement).toBe(removeButton("a11y"));
      await userEvent.keyboard("{Delete}");
      expect(document.activeElement).toBe(removeButton("forms"));
      await userEvent.keyboard("{Enter}");
      expect(tags()).toEqual(["css"]);
      expect(document.activeElement).toBe(input);
    });

    test("keeps the text that does not fit, or that the app refuses", async () => {
      const { input } = mount({ max: 1, defaultValue: ["css"] });
      await userEvent.type(input, "a11y{Enter}");
      expect(tags()).toEqual(["css"]);
      expect(input.value).toBe("a11y");
      expect(status()).toBe("Only 1 tag fits");
      const other = mount({ onValueChange: (_, details) => details.cancel() });
      await userEvent.type(other.input, "nope{Enter}");
      expect(other.input.value).toBe("nope");
    });

    test("stays as given while controlled", async () => {
      const { input } = mount({ value: ["css"] });
      await userEvent.type(input, "a11y{Enter}");
      expect(tags()).toEqual(["css"]);
    });

    test("shows its remove buttons when it has a name, unless it is disabled", () => {
      mount({ name: "tag", defaultValue: ["on"] });
      mount({ name: "tag", defaultValue: ["off"], disabled: true });
      expect(removeButton("on").checkVisibility()).toBe(true);
      expect(removeButton("off").checkVisibility()).toBe(false);
    });

    test("submits each tag, asks for one when required, and resets", async () => {
      const { host, input } = mount({ name: "tag", required: true }, "form");
      const form = host as unknown as HTMLFormElement;
      expect(form.checkValidity()).toBe(false);
      await userEvent.type(input, "css,a11y,");
      expect(new FormData(form).getAll("tag")).toEqual(["css", "a11y"]);
      expect(form.checkValidity()).toBe(true);
      form.reset();
      await expect.poll(tags).toEqual([]);
    });
  });
}
