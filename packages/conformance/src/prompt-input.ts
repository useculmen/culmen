import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/prompt-input";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export interface PromptInputContract extends SpecProps<typeof spec> {
  "aria-label": string;
  submitLabel: string;
  placeholder?: string;
  class?: string;
  onSubmit?: (prompt: string) => void;
  onStop?: () => void;
}

export type Render = (props: PromptInputContract, container: HTMLElement) => () => void;

const host = () => {
  const element = document.createElement("main");
  element.style.cssText =
    "inline-size: 24rem; padding: 1rem; background: var(--culmen-color-bg-canvas)";
  document.body.append(element);
  return element;
};

const label = (given: Partial<PromptInputContract>) => (given.streaming ? "Stop" : "Send");

export function describePromptInput(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (overrides: Partial<PromptInputContract> = {}) => {
    disposers.push(
      render(
        {
          "aria-label": "Prompt",
          placeholder: "Ask anything",
          submitLabel: label(overrides),
          ...overrides,
        },
        host(),
      ),
    );
    const root = document.querySelector<HTMLFormElement>("form.culmen-prompt-input")!;
    return {
      root,
      field: root.querySelector("textarea")!,
      submit: root.querySelector<HTMLButtonElement>(".culmen-prompt-input__submit")!,
    };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const cases = [{}, ...propCases(spec)];

  describe.each(["light", "dark"])("PromptInput in %s mode", (mode) => {
    test.each(cases.map((props) => [JSON.stringify(props), props] as const))(
      "%s passes axe",
      async (_, props) => {
        document.body.dataset.mode = mode;
        mount(props);
        const { violations } = await axe.run(document.body);
        expect(violations.map((violation) => violation.id)).toEqual([]);
      },
    );
  });

  describe("PromptInput spec conformance", () => {
    test.each(cases.map((props) => [JSON.stringify(props), props] as const))(
      "renders the markup in the spec with %s",
      (_, props) => {
        const { root } = mount(props);
        const expected = document.createElement("div");
        disposers.push(
          renderMarkup(spec)(
            {
              ...props,
              "aria-label": "Prompt",
              placeholder: "Ask anything",
              submitLabel: label(props),
            },
            expected,
          ),
        );
        expect(structure(root)).toEqual(structure(expected.firstElementChild!));
      },
    );

    test("exposes every documented data attribute", () => {
      const { root } = mount({ streaming: true });
      for (const attribute of spec.dataAttributes) expect(root.hasAttribute(attribute)).toBe(true);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount().root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the form and native attributes to the field", () => {
      const { root, field } = mount({ class: "app-composer" });
      expect(root.classList.contains("culmen-prompt-input")).toBe(true);
      expect(root.classList.contains("app-composer")).toBe(true);
      expect(field.getAttribute("aria-label")).toBe("Prompt");
      expect(field.placeholder).toBe("Ask anything");
    });

    test("meets the 24 by 24 CSS pixel target size", () => {
      const { width, height } = mount().submit.getBoundingClientRect();
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    });
  });

  describe.runIf(scripted)("PromptInput behavior", () => {
    test("sends on Enter and clears the field", async () => {
      const onSubmit = vi.fn();
      const { field } = mount({ onSubmit });
      await userEvent.type(field, "Hello{Enter}");
      expect(onSubmit).toHaveBeenCalledExactlyOnceWith("Hello");
      expect(field.value).toBe("");
    });

    test("adds a line on Shift+Enter", async () => {
      const onSubmit = vi.fn();
      const { field } = mount({ onSubmit });
      await userEvent.type(field, "One{Shift>}{Enter}{/Shift}Two");
      expect(field.value).toBe("One\nTwo");
      expect(onSubmit).not.toHaveBeenCalled();
    });

    test("ignores Enter while composing text with an input method", () => {
      const onSubmit = vi.fn();
      const { field } = mount({ onSubmit });
      field.value = "かな";
      field.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true }),
      );
      expect(onSubmit).not.toHaveBeenCalled();
    });

    test("does not send an empty prompt", async () => {
      const onSubmit = vi.fn();
      const { field, submit } = mount({ onSubmit });
      await userEvent.type(field, "   {Enter}");
      await userEvent.click(submit);
      expect(onSubmit).not.toHaveBeenCalled();
    });

    test("stops a streaming reply from its button and never on Enter", async () => {
      const onSubmit = vi.fn();
      const onStop = vi.fn();
      const { field, submit } = mount({ streaming: true, onSubmit, onStop });
      await userEvent.type(field, "Next question{Enter}");
      expect(onStop).not.toHaveBeenCalled();
      expect(field.value).toBe("Next question");
      await userEvent.click(submit);
      expect(onStop).toHaveBeenCalledOnce();
      expect(onSubmit).not.toHaveBeenCalled();
      expect(submit.textContent).toBe("Stop");
    });
  });

  describe("PromptInput in forced colors", () => {
    test.runIf(server.browser === "chromium")(
      "keeps a visible boundary on the form and the button",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const { root, submit } = mount();
          for (const element of [root, submit]) {
            const style = getComputedStyle(element);
            expect(style.borderTopStyle).toBe("solid");
            expect(style.borderTopColor).not.toBe("rgba(0, 0, 0, 0)");
          }
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });
}
