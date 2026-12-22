import spec from "@culmen/core/specs/autocomplete";
import type { SpecProps } from "@culmen/core";
import { describeField, uiSdkContract, type FieldContract, type Render } from "./field.ts";
import { expectNoAxeViolations } from "./overlay.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

interface Suggestion {
  value: string;
  label: string;
  group?: string;
  disabled?: boolean;
}

export const autocompleteItems: readonly Suggestion[] = [
  { value: "designer", label: "Designer" },
  { value: "developer", label: "Developer" },
  { value: "director", label: "Director", disabled: true },
  { value: "manager", label: "Product manager" },
];

export interface AutocompleteContract extends FieldContract, SpecProps<typeof spec> {
  placeholder?: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  items?: readonly Suggestion[];
  search?: (text: string, options: { signal: AbortSignal }) => Promise<Suggestion[]>;
}

const contract = uiSdkContract(new Set(["data-size"]), () => false);

const visible = () =>
  [...document.querySelectorAll<HTMLElement>('[role="option"]:not([hidden])')].map(
    (option) => option.textContent,
  );
const status = () => document.querySelector('[role="status"]')?.textContent;

export function describeAutocomplete(
  render: Render<AutocompleteContract>,
  { scripted = true } = {},
) {
  describeField(render, spec, contract);

  const disposers: (() => void)[] = [];

  const mount = (props: Partial<AutocompleteContract> = {}, tag = "main") => {
    const host = document.createElement(tag);
    host.style.cssText = "inline-size: 20rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ label: "Job title", ...props }, host));
    return { host, input: host.querySelector<HTMLInputElement>('[role="combobox"]')! };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  test("Autocomplete forwards native attributes to the input", () => {
    expect(mount({ placeholder: "Designer" }).input.placeholder).toBe("Designer");
  });

  describe.runIf(scripted)("Autocomplete suggestions", () => {
    test.each(["light", "dark"])("pass axe while open in %s", async (mode) => {
      document.body.dataset.mode = mode;
      await userEvent.type(mount().input, "de");
      await userEvent.keyboard("{ArrowDown}");
      expect(document.querySelector("[data-highlighted]")).not.toBe(null);
      await expectNoAxeViolations();
    });

    test("narrow as the person types, mark the match and fill in the picked one", async () => {
      const onValueChange = vi.fn();
      const { input } = mount({ onValueChange });
      await userEvent.type(input, "man");
      expect(visible()).toEqual(["Product manager"]);
      expect(document.querySelector("mark")!.textContent).toBe("man");
      await userEvent.keyboard("{ArrowDown}{Enter}");
      expect(input.value).toBe("Product manager");
      expect(input.getAttribute("aria-expanded")).toBe("false");
      expect(onValueChange).toHaveBeenLastCalledWith("Product manager", expect.anything());
    });

    test("keep text that matches nothing, and say so", async () => {
      const { input } = mount();
      await userEvent.type(input, "Head of tea");
      expect(status()).toBe("No suggestions");
      await userEvent.tab();
      expect(input.value).toBe("Head of tea");
    });

    test("skip disabled ones and close with Escape, keeping the text", async () => {
      const { input } = mount();
      await userEvent.type(input, "d");
      await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
      expect(document.querySelector("[data-highlighted]")!.textContent).toBe("Product manager");
      await userEvent.keyboard("{Escape}");
      expect(input.getAttribute("aria-expanded")).toBe("false");
      expect(input.value).toBe("d");
    });

    test("are named by their group", async () => {
      const { input } = mount({ items: [{ value: "a", label: "Designer", group: "Design" }] });
      await userEvent.type(input, "des");
      const group = document.querySelector('[role="group"]')!;
      expect(document.getElementById(group.getAttribute("aria-labelledby")!)!.textContent).toBe(
        "Design",
      );
    });

    test("stay as given while controlled", async () => {
      const onValueChange = vi.fn();
      const { input } = mount({ value: "Designer", onValueChange });
      await userEvent.type(input, "s");
      expect(onValueChange).toHaveBeenCalledWith("Designers", expect.anything());
      expect(input.value).toBe("Designer");
    });

    test("submit the text under the field's name, and Enter submits typed text", async () => {
      const { host, input } = mount({ name: "title", required: true }, "form");
      const form = host as HTMLFormElement;
      const sent: unknown[] = [];
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        sent.push(new FormData(form).get("title"));
      });
      expect(form.checkValidity()).toBe(false);
      await userEvent.type(input, "Head of tea{Enter}");
      expect(sent).toEqual(["Head of tea"]);
    });

    test("come from a search, which says when it fails", async () => {
      const search = vi.fn(async () => [{ value: "x", label: "High Street" }]);
      search.mockRejectedValueOnce(new Error("offline"));
      const { input } = mount({ search });
      await userEvent.type(input, "h");
      expect(status()).toBe("Searching");
      await vi.waitFor(() => expect(status()).toContain("failed"));
      await userEvent.type(input, "i");
      await vi.waitFor(() => expect(visible()).toEqual(["High Street"]));
      expect(search).toHaveBeenLastCalledWith("hi", { signal: expect.any(AbortSignal) });
    });
  });
}
