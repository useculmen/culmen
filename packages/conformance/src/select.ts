import spec from "@culmen/core/specs/select";
import type { SpecProps } from "@culmen/core";
import axe from "axe-core";
import { animationsDone, expectSheet, usePhone } from "./overlay.ts";
import { describeField, uiSdkContract, type FieldContract, type Render } from "./field.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, page, server, userEvent } from "vitest/browser";

export const selectItems = [
  { value: "viewer", label: "Viewer" },
  { value: "editor", label: "Editor" },
  { value: "owner", label: "Owner", disabled: true },
  { value: "admin", label: "Admin" },
] as const;

export interface SelectContract extends FieldContract, SpecProps<typeof spec> {
  placeholder?: string;
  name?: string;
  value?: string | string[] | null;
  defaultValue?: string | string[] | null;
  onValueChange?: (value: string | string[] | null) => void;
  multiple?: boolean;
  searchable?: boolean;
  clearable?: boolean;
  items?: readonly { value: string; label: string; group?: string; keywords?: string[] }[];
}

const contract = uiSdkContract(
  new Set(["data-size", "data-placeholder"]),
  (node) => node.tag === "textarea",
);

const listbox = () => document.querySelector<HTMLElement>('[role="listbox"][data-open]');
const combobox = () => page.getByRole("combobox", { name: "Role" });
const options = () => [...document.querySelectorAll<HTMLElement>('[role="option"]')];

const shown = () =>
  options()
    .filter((option) => option.checkVisibility())
    .map((option) => option.textContent);
const headings = () =>
  [...document.querySelectorAll<HTMLElement>('[role="group"]')]
    .filter((group) => group.checkVisibility())
    .map((group) => document.getElementById(group.getAttribute("aria-labelledby")!)!.textContent);

const clear = () => document.querySelector<HTMLElement>(".culmen-select__clear");

const regions = [
  { value: "nl", label: "Netherlands", group: "Europe", keywords: ["Holland"] },
  { value: "pe", label: "Peru", group: "Americas" },
  { value: "no", label: "Norway", group: "Europe" },
];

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
        await animationsDone();
        const { violations } = await axe.run(document.body);
        expect(violations.map((violation) => violation.id)).toEqual([]);
      });
    });

    test("opens as a sheet on a phone", async () => {
      await usePhone();
      const trigger = mount({});
      await userEvent.click(combobox());
      await expectSheet(
        () => document.querySelector(".culmen-select__content"),
        ".culmen-select__item",
      );
      await userEvent.click(options()[1]!);
      expect(trigger.textContent).toBe("Editor");
      await expect.poll(listbox).toBe(null);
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
      expect(onValueChange).toHaveBeenLastCalledWith("editor", expect.anything());
      expect(trigger.textContent).toBe("Editor");
      expect(listbox()).toBe(null);
      expect(document.activeElement).toBe(trigger);
    });

    test("skips disabled options", async () => {
      const onValueChange = vi.fn();
      const trigger = mount({ defaultValue: "editor", onValueChange });
      trigger.focus();
      await userEvent.keyboard("{Enter}{ArrowDown}{Enter}");
      expect(onValueChange).toHaveBeenLastCalledWith("admin", expect.anything());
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
      await userEvent.click(combobox());
      await userEvent.click(options()[3]!);
      expect(trigger.textContent).toBe("Admin");
    });

    test("stays as given while controlled", async () => {
      const onValueChange = vi.fn();
      const trigger = mount({ value: "viewer", onValueChange });
      await userEvent.click(combobox());
      await userEvent.click(options()[1]!);
      expect(onValueChange).toHaveBeenCalledWith("editor", expect.anything());
      expect(trigger.textContent).toBe("Viewer");
    });

    test("submits its value under its name and blocks submission when required and empty", async () => {
      const form = document.createElement("form");
      const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
      form.addEventListener("submit", onSubmit);
      document.body.append(form);
      disposers.push(render({ label: "Role", name: "role", required: true }, form));
      expect(form.checkValidity()).toBe(false);
      await userEvent.click(combobox());
      await userEvent.click(options()[0]!);
      expect(new FormData(form).get("role")).toBe("viewer");
      expect(form.checkValidity()).toBe(true);
    });
  });

  describe.runIf(scripted)("Select with several choices", () => {
    test("keeps the list open and sums up what is chosen", async () => {
      const onValueChange = vi.fn();
      const trigger = mount({ multiple: true, onValueChange });
      await userEvent.click(combobox());
      await userEvent.click(options()[0]!);
      expect(listbox()).not.toBe(null);
      await userEvent.click(options()[1]!);
      expect(trigger.textContent).toBe("Viewer and Editor");
      await userEvent.click(options()[3]!);
      expect(trigger.textContent).toBe("Viewer, Editor, and 1 more");
      await userEvent.click(options()[0]!);
      expect(onValueChange).toHaveBeenLastCalledWith(["editor", "admin"], expect.anything());
    });

    test("submits every value under its name", () => {
      const form = document.createElement("form");
      document.body.append(form);
      disposers.push(
        render(
          { label: "Role", name: "role", multiple: true, defaultValue: ["viewer", "admin"] },
          form,
        ),
      );
      expect(new FormData(form).getAll("role")).toEqual(["viewer", "admin"]);
    });
  });

  describe.runIf(scripted)("Select search and groups", () => {
    test.each(["light", "dark"])(
      "passes axe with a search field and groups in %s",
      async (mode) => {
        document.body.dataset.mode = mode;
        mount({ searchable: true, clearable: true, items: regions, defaultValue: "pe" });
        await userEvent.click(combobox());
        expect(headings()).toEqual(["Europe", "Americas"]);
        await animationsDone();
        const { violations } = await axe.run(document.body);
        expect(violations.map((violation) => violation.id)).toEqual([]);
      },
    );

    test("filters by label and keyword, hides empty groups and chooses with Enter", async () => {
      const trigger = mount({ searchable: true, items: regions });
      trigger.focus();
      await userEvent.keyboard("{Enter}");
      await vi.waitFor(() => expect(document.activeElement!.tagName).toBe("INPUT"));
      expect(shown()).toEqual(["Netherlands", "Norway", "Peru"]);
      await userEvent.keyboard("per");
      expect(headings()).toEqual(["Americas"]);
      await userEvent.keyboard("{Backspace}{Backspace}{Backspace}holl");
      expect(shown()).toEqual(["Netherlands"]);
      await userEvent.keyboard("{ArrowDown}{Enter}");
      expect(trigger.textContent).toBe("Netherlands");
      expect(document.activeElement).toBe(trigger);
    });

    test("scrolls the options and not the search field", async () => {
      const items = Array.from({ length: 40 }, (_, index) => ({
        value: `${index}`,
        label: `Option ${index}`,
      }));
      mount({ searchable: true, items });
      await userEvent.click(combobox());
      await animationsDone();
      const search = document.querySelector(".culmen-select__search")!.getBoundingClientRect();
      const list = document.querySelector<HTMLElement>(".culmen-select__list")!;
      const content = document.querySelector<HTMLElement>(".culmen-select__content")!;
      expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
      expect(content.scrollHeight).toBeLessThanOrEqual(content.clientHeight);
      expect(list.getBoundingClientRect().top).toBeGreaterThanOrEqual(search.bottom);
      await userEvent.keyboard("{ArrowUp}");
      await expect.poll(() => list.scrollTop).toBeGreaterThan(100);
    });

    test("says so when nothing matches", async () => {
      mount({ searchable: true, items: regions });
      await userEvent.click(combobox());
      await userEvent.type(document.querySelector(".culmen-select__search")!, "zz");
      expect(shown()).toEqual([]);
      expect(document.querySelector('[role="status"]')!.textContent).toBe("No matches");
    });
  });

  describe.runIf(scripted)("Select clear button", () => {
    test("shows only while something is chosen, clears it and returns focus", async () => {
      const onValueChange = vi.fn();
      const trigger = mount({ clearable: true, defaultValue: "editor", size: "sm", onValueChange });
      const { width, height } = clear()!.getBoundingClientRect();
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      await userEvent.click(clear()!);
      expect(onValueChange).toHaveBeenLastCalledWith(null, expect.anything());
      expect(trigger.textContent).toBe("Choose a role");
      expect(clear()).toBe(null);
      expect(document.activeElement).toBe(trigger);
      expect(listbox()).toBe(null);
    });
  });
}
