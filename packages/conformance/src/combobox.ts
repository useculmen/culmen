import spec from "@culmen/core/specs/combobox";
import type { SpecProps } from "@culmen/core";
import axe from "axe-core";
import { animationsDone } from "./overlay.ts";
import { describeField, uiSdkContract, type FieldContract, type Render } from "./field.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export const comboboxItems = [
  { value: "nl", label: "Netherlands" },
  { value: "nz", label: "New Zealand", disabled: true },
  { value: "ni", label: "Nicaragua" },
  { value: "no", label: "Norway" },
  { value: "pe", label: "Peru" },
] as const;

interface ComboboxChoice {
  value: string;
  label: string;
  group?: string;
  disabled?: boolean;
}

export interface ComboboxContract extends FieldContract, SpecProps<typeof spec> {
  placeholder?: string;
  name?: string;
  value?: string | string[] | null;
  defaultValue?: string | string[] | null;
  onValueChange?: (value: string | string[] | null) => void;
  multiple?: boolean;
  items?: readonly ComboboxChoice[];
  search?: (text: string, options: { signal: AbortSignal }) => Promise<ComboboxChoice[]>;
  onCreate?: (text: string) => Promise<ComboboxChoice>;
}

const contract = uiSdkContract(new Set(["data-size"]), (node) => node.tag === "textarea");

const listbox = () => document.querySelector<HTMLElement>('[role="listbox"]');
const chips = () =>
  [...document.querySelectorAll(".culmen-combobox__chip")].map((chip) => chip.textContent);
const status = () => document.querySelector('[role="status"]')!.textContent;
const visible = () =>
  [...document.querySelectorAll<HTMLElement>('[role="option"]:not([hidden])')].map(
    (option) => option.textContent,
  );

const headings = () =>
  [...document.querySelectorAll<HTMLElement>('[role="group"]')]
    .filter((group) => group.checkVisibility())
    .map((group) => document.getElementById(group.getAttribute("aria-labelledby")!)!)
    .map((heading) => heading.textContent);
const createOption = () => document.querySelector<HTMLElement>(".culmen-combobox__create");
const slowForShortText = async (text: string) => {
  await new Promise((resolve) => setTimeout(resolve, text === "a" ? 400 : 0));
  return [{ value: text, label: `Result ${text}` }];
};

export function describeCombobox(render: Render<ComboboxContract>, { scripted = true } = {}) {
  describeField(render, spec, contract);

  const disposers: (() => void)[] = [];

  const mount = (props: Partial<ComboboxContract> = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 20rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ label: "Country", ...props }, host));
    return {
      input: host.querySelector<HTMLInputElement>('[role="combobox"]')!,
      trigger: host.querySelector<HTMLButtonElement>(".culmen-combobox__trigger")!,
    };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe("Combobox input", () => {
    test("forwards native attributes to the input", () => {
      expect(mount({ placeholder: "Search countries" }).input.placeholder).toBe("Search countries");
    });

    test("meets the 24 by 24 CSS pixel target size at the smallest size", () => {
      for (const element of Object.values(mount({ size: "sm" }))) {
        const { width, height } = element.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });

    test.runIf(server.browser === "chromium")(
      "keeps a visible boundary in forced colors",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const style = getComputedStyle(mount().input.parentElement!);
          expect(style.borderTopStyle).toBe("solid");
          expect(Number.parseFloat(style.borderTopWidth)).toBeGreaterThanOrEqual(1);
          expect(style.borderTopColor).not.toBe("rgba(0, 0, 0, 0)");
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });

  describe.runIf(scripted)("Combobox list", () => {
    describe.each(["light", "dark"])("in %s mode", (mode) => {
      test("passes axe while filtered, with an option highlighted and one selected", async () => {
        document.body.dataset.mode = mode;
        const { input } = mount({ defaultValue: "no" });
        await userEvent.click(input);
        await userEvent.keyboard("{ArrowDown}");
        expect(document.querySelector("[data-highlighted]")).not.toBe(null);
        expect(document.querySelector("[data-selected]")).not.toBe(null);
        await animationsDone();
        const { violations } = await axe.run(document.body);
        expect(violations.map((violation) => violation.id)).toEqual([]);
      });
    });

    test("filters as the user types and chooses with the keyboard", async () => {
      const onValueChange = vi.fn();
      const { input } = mount({ onValueChange });
      await userEvent.type(input, "ni");
      expect(input.getAttribute("aria-expanded")).toBe("true");
      expect(visible()).toEqual(["Nicaragua"]);
      await userEvent.keyboard("{ArrowDown}{Enter}");
      expect(onValueChange).toHaveBeenLastCalledWith("ni", expect.anything());
      expect(input.value).toBe("Nicaragua");
      expect(input.getAttribute("aria-expanded")).toBe("false");
    });

    test("skips disabled options", async () => {
      const onValueChange = vi.fn();
      const { input } = mount({ onValueChange });
      await userEvent.type(input, "n");
      await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
      expect(onValueChange).toHaveBeenLastCalledWith("ni", expect.anything());
    });

    test("finds a name with a letter left out, and not from two letters", async () => {
      const { input } = mount();
      await userEvent.type(input, "nr");
      expect(visible()).toEqual([]);
      await userEvent.type(input, "way");
      expect(visible()).toEqual(["Norway"]);
    });

    test.runIf(scripted)("puts the closest match first, for the keyboard too", async () => {
      const onValueChange = vi.fn();
      const { input } = mount({
        onValueChange,
        items: [
          { value: "ro", label: "Romania" },
          { value: "om", label: "Oman" },
        ],
      });
      await userEvent.type(input, "oman");
      expect(visible()).toEqual(["Oman", "Romania"]);
      await userEvent.keyboard("{ArrowDown}{Enter}");
      expect(onValueChange).toHaveBeenLastCalledWith("om", expect.anything());
    });

    test("says so when nothing matches", async () => {
      const { input } = mount();
      await userEvent.type(input, "xyz");
      expect(visible()).toEqual([]);
      expect(document.querySelector('[role="status"]')!.textContent).not.toBe("");
    });

    test("opens the whole list from the button and closes with Escape", async () => {
      const onValueChange = vi.fn();
      const { input, trigger } = mount({ onValueChange });
      await userEvent.click(trigger);
      expect(visible()).toEqual(comboboxItems.map((item) => item.label));
      await userEvent.keyboard("{Escape}");
      expect(input.getAttribute("aria-expanded")).toBe("false");
      expect(onValueChange).not.toHaveBeenCalled();
    });

    test("chooses by pointer", async () => {
      const { input, trigger } = mount();
      await userEvent.click(trigger);
      await userEvent.click(listbox()!.querySelector<HTMLElement>('[role="option"]:last-child')!);
      expect(input.value).toBe("Peru");
    });

    test("stays as given while controlled", async () => {
      const onValueChange = vi.fn();
      const { input, trigger } = mount({ value: "pe", onValueChange });
      await userEvent.click(trigger);
      await userEvent.click(listbox()!.querySelector<HTMLElement>('[role="option"]')!);
      expect(onValueChange).toHaveBeenCalledWith("nl", expect.anything());
      expect(input.value).toBe("Peru");
    });

    test("submits its value under its name and blocks submission when required and empty", async () => {
      const form = document.createElement("form");
      document.body.append(form);
      disposers.push(render({ label: "Country", name: "country", required: true }, form));
      expect(form.checkValidity()).toBe(false);
      await userEvent.type(form.querySelector('[role="combobox"]')!, "peru{ArrowDown}{Enter}");
      expect(new FormData(form).get("country")).toBe("pe");
      expect(form.checkValidity()).toBe(true);
    });
  });

  describe.runIf(scripted)("Combobox with several choices", () => {
    test.each(["light", "dark"])("passes axe with chips and the list open in %s", async (mode) => {
      document.body.dataset.mode = mode;
      const { trigger } = mount({ multiple: true, defaultValue: ["no", "pe"] });
      await userEvent.click(trigger);
      await animationsDone();
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });

    test("adds a chip for each choice, keeps the list open and empties the text", async () => {
      const onValueChange = vi.fn();
      const { input } = mount({ multiple: true, onValueChange });
      await userEvent.type(input, "nor{ArrowDown}{Enter}");
      expect(chips()).toEqual(["Norway"]);
      expect(input.value).toBe("");
      expect(input.getAttribute("aria-expanded")).toBe("true");
      await userEvent.type(input, "per{ArrowDown}{Enter}");
      expect(chips()).toEqual(["Norway", "Peru"]);
      expect(onValueChange).toHaveBeenLastCalledWith(["no", "pe"], expect.anything());
    });

    test("removes a chip with its named button and the last one with Backspace", async () => {
      const onValueChange = vi.fn();
      const { input } = mount({
        multiple: true,
        defaultValue: ["nl", "no", "pe"],
        onValueChange,
      });
      const remove = document.querySelector<HTMLElement>('[aria-label="Remove Norway"]')!;
      const { width, height } = remove.getBoundingClientRect();
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      await userEvent.click(remove);
      expect(chips()).toEqual(["Netherlands", "Peru"]);
      await userEvent.click(input);
      await userEvent.keyboard("{Backspace}");
      expect(onValueChange).toHaveBeenLastCalledWith(["nl"], expect.anything());
      expect(chips()).toEqual(["Netherlands"]);
    });

    test("stays as given while controlled", async () => {
      const { input } = mount({ multiple: true, value: ["nl"] });
      await userEvent.type(input, "per{ArrowDown}{Enter}");
      expect(chips()).toEqual(["Netherlands"]);
    });

    test("submits every value under its name", async () => {
      const form = document.createElement("form");
      document.body.append(form);
      disposers.push(
        render(
          { label: "Country", name: "country", multiple: true, defaultValue: ["nl", "pe"] },
          form,
        ),
      );
      expect(new FormData(form).getAll("country")).toEqual(["nl", "pe"]);
    });
  });

  describe.runIf(scripted)("Combobox groups", () => {
    test("names each group and hides a group with no match", async () => {
      const { input, trigger } = mount({
        items: [
          { value: "nl", label: "Netherlands", group: "Europe" },
          { value: "pe", label: "Peru", group: "Americas" },
          { value: "no", label: "Norway", group: "Europe" },
        ],
      });
      await userEvent.click(trigger);
      expect(headings()).toEqual(["Europe", "Americas"]);
      expect(visible()).toEqual(["Netherlands", "Norway", "Peru"]);
      await userEvent.type(input, "per");
      expect(headings()).toEqual(["Americas"]);
    });
  });

  describe.runIf(scripted)("Combobox server search", () => {
    test("shows what the search returns and keeps the label of a choice it found", async () => {
      const search = vi.fn(async () => [{ value: "fj", label: "Fiji" }]);
      const { input } = mount({ multiple: true, search });
      await userEvent.type(input, "island");
      expect(status()).toBe("Searching");
      await vi.waitFor(() => expect(visible()).toEqual(["Fiji"]));
      expect(search).toHaveBeenCalledTimes(1);
      expect(search).toHaveBeenCalledWith("island", { signal: expect.any(AbortSignal) });
      await userEvent.keyboard("{ArrowDown}{Enter}");
      expect(chips()).toEqual(["Fiji"]);
      expect(visible()).toEqual(comboboxItems.map((item) => item.label));
    });

    test("ignores the answer to older text", async () => {
      const { input } = mount({ search: slowForShortText });
      await userEvent.type(input, "a");
      await new Promise((resolve) => setTimeout(resolve, 250));
      await userEvent.type(input, "b");
      await vi.waitFor(() => expect(visible()).toEqual(["Result ab"]));
      await new Promise((resolve) => setTimeout(resolve, 250));
      expect(visible()).toEqual(["Result ab"]);
    });

    test("says when the search failed and when it found nothing", async () => {
      const search = vi.fn(async (): Promise<ComboboxChoice[]> => []);
      search.mockRejectedValueOnce(new Error("offline"));
      const { input } = mount({ search });
      await userEvent.type(input, "x");
      await vi.waitFor(() => expect(status()).toContain("failed"));
      await userEvent.type(input, "y");
      await vi.waitFor(() => expect(status()).toBe("No matches"));
    });
  });

  describe.runIf(scripted)("Combobox create", () => {
    test("offers text that matches no choice and picks what was created", async () => {
      const onValueChange = vi.fn();
      const onCreate = vi.fn(async (text: string) => ({ value: "id-1", label: text }));
      const { input } = mount({ multiple: true, defaultValue: ["pe"], onCreate, onValueChange });
      await userEvent.type(input, "norway");
      expect(createOption()).toBe(null);
      await userEvent.clear(input);
      await userEvent.type(input, "Atlantis");
      expect(createOption()!.textContent).toBe("Create “Atlantis”");
      await userEvent.click(createOption()!);
      await vi.waitFor(() => expect(chips()).toEqual(["Peru", "Atlantis"]));
      expect(onCreate).toHaveBeenCalledWith("Atlantis");
      expect(onValueChange).toHaveBeenLastCalledWith(["pe", "id-1"], expect.anything());
      expect(input.value).toBe("");
    });

    test("keeps what was typed while the choice was being created", async () => {
      const saving = Promise.withResolvers<void>();
      const { input } = mount({
        multiple: true,
        onCreate: async (text) => {
          await saving.promise;
          return { value: "id-1", label: text };
        },
      });
      await userEvent.type(input, "Atlantis");
      await userEvent.click(createOption()!);
      await userEvent.clear(input);
      await userEvent.type(input, "per");
      saving.resolve();
      await vi.waitFor(() => expect(chips()).toEqual(["Atlantis"]));
      await vi.waitFor(() => expect(createOption()!.textContent).toBe("Create “per”"));
      expect(input.value).toBe("per");
    });

    test("does not offer to create a choice that is already picked", async () => {
      const { input } = mount({
        multiple: true,
        onCreate: async (text) => ({ value: "id-1", label: text }),
      });
      await userEvent.type(input, "Atlantis");
      await userEvent.click(createOption()!);
      await vi.waitFor(() => expect(chips()).toEqual(["Atlantis"]));
      await userEvent.type(input, "atlantis");
      expect(createOption()).toBe(null);
    });

    test("shows the created choice in the input when only one can be picked", async () => {
      const { input } = mount({ onCreate: async (text) => ({ value: "id-1", label: text }) });
      await userEvent.type(input, "Atlantis");
      await userEvent.click(createOption()!);
      await vi.waitFor(() => expect(input.getAttribute("aria-expanded")).toBe("false"));
      expect(input.value).toBe("Atlantis");
    });

    test("says when creating failed and changes nothing", async () => {
      const onValueChange = vi.fn();
      const { input } = mount({
        onCreate: () => Promise.reject(new Error("offline")),
        onValueChange,
      });
      await userEvent.type(input, "Atlantis");
      await userEvent.click(createOption()!);
      await vi.waitFor(() => expect(createOption()!.textContent).toContain("Could not create"));
      expect(onValueChange).not.toHaveBeenCalled();
    });
  });
}
