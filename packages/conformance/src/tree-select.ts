import spec from "@culmen/core/specs/tree-select";
import type { SpecProps } from "@culmen/core";
import axe from "axe-core";
import { describeField, uiSdkContract, type FieldContract, type Render } from "./field.ts";
import { animationsDone, expectSheet, usePhone } from "./overlay.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

interface Item {
  value: string;
  label: string;
  disabled?: boolean;
  children?: Item[];
}

const longName = "Research and accessibility for every product in every region we work in";

export const treeSelectItems: Item[] = [
  {
    value: "engineering",
    label: "Engineering",
    children: [
      {
        value: "platform",
        label: "Platform",
        children: [
          { value: "build", label: "Build" },
          { value: "cloud", label: "Cloud" },
        ],
      },
      { value: "mobile", label: "Mobile" },
    ],
  },
  { value: "design", label: "Design" },
  { value: "legal", label: "Legal", disabled: true },
  { value: "research", label: longName },
];

export interface TreeSelectContract extends FieldContract, SpecProps<typeof spec> {
  placeholder?: string;
  name?: string;
  items?: Item[];
  multiple?: boolean;
  clearable?: boolean;
  value?: string | string[] | null;
  defaultValue?: string | string[] | null;
  onValueChange?: (value: string | string[] | null, details: { cancel: () => void }) => void;
}

const contract = uiSdkContract(
  new Set(["data-size", "data-placeholder", "data-read-only"]),
  ({ tag }) => tag === "input",
);

const nestedItemsShareText = { rules: { "label-content-name-mismatch": { enabled: false } } };

const popup = () => document.querySelector<HTMLElement>('[role="dialog"][data-open]');
const rows = () => [...document.querySelectorAll<HTMLElement>('[role="treeitem"]')];
const textOf = (item: HTMLElement) => item.querySelector(".culmen-tree__text")!.textContent;
const names = () => rows().map(textOf);
const row = (name: string) => rows().find((item) => textOf(item) === name)!;
const label = (name: string) => row(name).querySelector<HTMLElement>(".culmen-tree__text")!;
const arrow = (name: string) => row(name).querySelector<HTMLElement>(".culmen-tree__indicator")!;
const box = (name: string) => row(name).querySelector<HTMLElement>(".culmen-tree__checkbox")!;
const clear = () => document.querySelector<HTMLElement>(".culmen-select__clear");
const repeatEnter = () => {
  for (let press = 0; press < 3; press++)
    document.activeElement!.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", repeat: true, bubbles: true, cancelable: true }),
    );
};
const focused = () => {
  const active = document.activeElement as HTMLElement;
  return active.role === "treeitem" ? textOf(active) : active.role;
};

export function describeTreeSelect(render: Render<TreeSelectContract>, { scripted = true } = {}) {
  describeField(render, spec, contract);

  const disposers: (() => void)[] = [];

  const mount = (
    props: Partial<TreeSelectContract> = {},
    host: HTMLElement = document.createElement("main"),
  ) => {
    host.style.cssText = "inline-size: 20rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ label: "Team", placeholder: "Choose a team", ...props }, host));
    return host.querySelector<HTMLButtonElement>('[role="combobox"]')!;
  };

  const mountForm = (props: Partial<TreeSelectContract>) => {
    const form = document.createElement("form");
    const trigger = mount({ name: "team", ...props }, form);
    return { form, trigger, sent: () => new FormData(form).getAll("team") };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe("TreeSelect control", () => {
    test("forwards native attributes to the control", () => {
      expect(mount({ title: "Team" } as Partial<TreeSelectContract>).title).toBe("Team");
    });

    test("meets the 24 by 24 CSS pixel target size at the smallest size", () => {
      expect(mount({ size: "sm" }).getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
    });

    test.runIf(server.browser === "chromium")(
      "keeps a visible boundary in forced colors",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const style = getComputedStyle(mount());
          expect(style.borderTopStyle).toBe("solid");
          expect(style.borderTopColor).not.toBe("rgba(0, 0, 0, 0)");
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });

  describe.runIf(scripted)("TreeSelect with one choice", () => {
    describe.each(["light", "dark"])("in %s mode", (mode) => {
      test.each([
        ["one choice", { defaultValue: "cloud", clearable: true }],
        ["several choices", { multiple: true, defaultValue: ["cloud", "design"] }],
      ])("passes axe while open with %s", async (_, props) => {
        document.body.dataset.mode = mode;
        await userEvent.click(mount(props));
        await expect.poll(popup).not.toBeNull();
        await animationsDone();
        const { violations } = await axe.run(document.body, nestedItemsShareText);
        expect(violations.map((violation) => violation.id)).toEqual([]);
      });
    });

    test("shows the placeholder, then the name of the choice", () => {
      expect(mount().textContent).toBe("Choose a team");
      expect(mount({ defaultValue: "cloud" }).textContent).toBe("Cloud");
      expect(mount({ value: "sales" }).textContent).toBe("sales");
    });

    test("opens from the keyboard, chooses with Enter and returns focus", async () => {
      const onValueChange = vi.fn();
      const trigger = mount({ onValueChange });
      trigger.focus();
      await userEvent.keyboard("{ArrowDown}");
      await expect.poll(focused).toBe("Engineering");
      expect(trigger.getAttribute("aria-expanded")).toBe("true");
      expect(popup()!.getAttribute("aria-labelledby")).toBe(
        trigger.getAttribute("aria-labelledby"),
      );
      await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowDown}{Enter}");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["mobile"]);
      await expect.poll(popup).toBeNull();
      expect(trigger.textContent).toBe("Mobile");
      expect(document.activeElement).toBe(trigger);
    });

    test("a held Enter opens the tree without choosing, and chooses only once", async () => {
      const onValueChange = vi.fn();
      const trigger = mount({ onValueChange });
      trigger.focus();
      await userEvent.keyboard("{Enter>}");
      await expect.poll(focused).toBe("Engineering");
      repeatEnter();
      expect(onValueChange).not.toHaveBeenCalled();
      expect(popup()).not.toBeNull();
      await userEvent.keyboard("{/Enter}{Enter>30/}");
      expect(onValueChange).toHaveBeenCalledOnce();
      await expect.poll(popup).toBeNull();
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      expect(document.activeElement).toBe(trigger);
    });

    test("chooses with Space, and Space on the choice keeps it", async () => {
      const onValueChange = vi.fn();
      const trigger = mount({ onValueChange });
      trigger.focus();
      await userEvent.keyboard(" ");
      await expect.poll(focused).toBe("Engineering");
      await userEvent.keyboard("{ArrowDown} ");
      await expect.poll(popup).toBeNull();
      expect(trigger.textContent).toBe("Design");
      await userEvent.keyboard("{Enter}");
      await expect.poll(focused).toBe("Design");
      await userEvent.keyboard(" ");
      await expect.poll(popup).toBeNull();
      expect(trigger.textContent).toBe("Design");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["design"]);
    });

    test("closes with Escape without choosing and returns focus", async () => {
      const onValueChange = vi.fn();
      const trigger = mount({ onValueChange });
      await userEvent.click(trigger);
      await expect.poll(focused).toBe("Engineering");
      await userEvent.keyboard("{ArrowDown}{Escape}");
      await expect.poll(popup).toBeNull();
      expect(onValueChange).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(trigger);
    });

    test("opens a branch from its arrow and chooses the branch from its row", async () => {
      const trigger = mount();
      await userEvent.click(trigger);
      await userEvent.click(arrow("Engineering"));
      expect(names()).toContain("Platform");
      expect(popup()).not.toBeNull();
      await userEvent.click(label("Platform"));
      await expect.poll(popup).toBeNull();
      expect(trigger.textContent).toBe("Platform");
    });

    test("opens at the choice, with the branches above it open", async () => {
      await userEvent.click(mount({ defaultValue: "cloud" }));
      await expect.poll(focused).toBe("Cloud");
      expect(row("Cloud").getAttribute("aria-selected")).toBe("true");
    });

    test("keeps the branches a person opened for the next time", async () => {
      const trigger = mount();
      await userEvent.click(trigger);
      await userEvent.click(arrow("Engineering"));
      await userEvent.keyboard("{Escape}");
      await expect.poll(popup).toBeNull();
      await userEvent.click(trigger);
      await expect.poll(names).toContain("Mobile");
    });

    test("does not choose a disabled item", async () => {
      const onValueChange = vi.fn();
      await userEvent.click(mount({ onValueChange }));
      await userEvent.click(label("Legal"));
      expect(onValueChange).not.toHaveBeenCalled();
      expect(popup()).not.toBeNull();
    });

    test("closes and keeps the choice when the same item is pressed again", async () => {
      const onValueChange = vi.fn();
      const trigger = mount({ defaultValue: "design", onValueChange });
      await userEvent.click(trigger);
      await userEvent.click(label("Design"));
      await expect.poll(popup).toBeNull();
      expect(trigger.textContent).toBe("Design");
      expect(onValueChange).not.toHaveBeenCalled();
    });

    test("stays as given while controlled, and stays open when the app refuses", async () => {
      const onValueChange = vi.fn((_: unknown, details: { cancel: () => void }) =>
        details.cancel(),
      );
      const trigger = mount({ value: "design", onValueChange });
      await userEvent.click(trigger);
      await userEvent.click(label("Engineering"));
      expect(onValueChange).toHaveBeenCalledWith("engineering", expect.anything());
      expect(trigger.textContent).toBe("Design");
      expect(popup()).not.toBeNull();
    });

    test("says so when there is nothing to choose", async () => {
      await userEvent.click(mount({ items: [] }));
      await expect.poll(() => popup()?.textContent).toBe("No choices");
    });

    test("renders no item of a closed branch, however large the tree is", async () => {
      const items = Array.from({ length: 40 }, (_, at) => ({
        value: `${at}`,
        label: `Branch ${at}`,
        children: Array.from({ length: 100 }, (__, leaf) => ({
          value: `${at}.${leaf}`,
          label: `Item ${at}.${leaf}`,
        })),
      }));
      const trigger = mount({ items, defaultValue: "7.50" });
      expect(rows()).toHaveLength(0);
      await userEvent.click(trigger);
      await expect.poll(focused).toBe("Item 7.50");
      expect(rows()).toHaveLength(140);
      const item = row("Item 7.50").getBoundingClientRect();
      const edge = popup()!.getBoundingClientRect();
      expect(item.top).toBeGreaterThanOrEqual(edge.top);
      expect(item.bottom).toBeLessThanOrEqual(edge.bottom);
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => rows().length).toBe(0);
    });

    test("keeps a long name inside the control and wraps it in the tree", async () => {
      const trigger = mount({ defaultValue: "research" });
      const value = trigger.querySelector(".culmen-select__value")!;
      expect(value.scrollWidth).toBeGreaterThan(value.clientWidth);
      expect(trigger.getBoundingClientRect().width).toBeLessThanOrEqual(320);
      await userEvent.click(trigger);
      await animationsDone();
      const text = label(longName);
      expect(text.scrollWidth).toBeLessThanOrEqual(text.clientWidth);
      expect(popup()!.scrollWidth).toBeLessThanOrEqual(popup()!.clientWidth);
    });

    test("opens as a sheet on a phone", async () => {
      await usePhone();
      const trigger = mount();
      await userEvent.click(trigger);
      await expectSheet(
        () => document.querySelector(".culmen-tree-select__content"),
        ".culmen-tree__label",
      );
      await userEvent.click(label("Design"));
      expect(trigger.textContent).toBe("Design");
      await expect.poll(popup).toBeNull();
    });
  });

  describe.runIf(scripted)("TreeSelect with several choices", () => {
    test("checks items, stays open and sums up what is chosen", async () => {
      const onValueChange = vi.fn();
      const trigger = mount({ multiple: true, onValueChange });
      await userEvent.click(trigger);
      const drawn = rows();
      await userEvent.click(label("Design"));
      expect(trigger.textContent).toBe("Design");
      await userEvent.click(box("Engineering"));
      expect(rows()).toEqual(drawn);
      expect(onValueChange).toHaveBeenLastCalledWith(
        expect.toSatisfy((value: string[]) =>
          ["build", "cloud", "mobile", "design"].every((item) => value.includes(item)),
        ),
        expect.anything(),
      );
      expect(trigger.textContent).toBe("Engineering and Design");
      await userEvent.click(label(longName));
      expect(trigger.textContent).toBe("Engineering, Design, and 1 more");
      expect(popup()).not.toBeNull();
      await userEvent.click(label("Design"));
      expect(row("Design").getAttribute("aria-checked")).toBe("false");
    });

    test("keeps chosen values that are not in the tree until they are cleared", async () => {
      const onValueChange = vi.fn();
      const trigger = mount({
        multiple: true,
        clearable: true,
        defaultValue: ["archived", "build"],
        onValueChange,
      });
      const last = () => (onValueChange.mock.lastCall![0] as string[]).toSorted();
      await userEvent.click(trigger);
      await userEvent.click(label("Design"));
      expect(last()).toEqual(["archived", "build", "design"]);
      await userEvent.click(box("Design"));
      expect(last()).toEqual(["archived", "build"]);
      await userEvent.click(box("Build"));
      expect(last()).toEqual(["archived"]);
      expect(trigger.textContent).toBe("archived");
      await userEvent.keyboard("{Escape}");
      await expect.poll(popup).toBeNull();
      await userEvent.click(clear()!);
      expect(last()).toEqual([]);
    });

    test("a held Enter checks an item once", async () => {
      const onValueChange = vi.fn();
      const trigger = mount({ multiple: true, defaultValue: ["design"], onValueChange });
      trigger.focus();
      await userEvent.keyboard("{Enter>}");
      await expect.poll(focused).toBe("Design");
      repeatEnter();
      expect(onValueChange).not.toHaveBeenCalled();
      await userEvent.keyboard("{/Enter}{Enter>4/}");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([[]]);
      expect(popup()).not.toBeNull();
    });

    test("checks from the keyboard, and Escape keeps what is checked", async () => {
      const trigger = mount({ multiple: true });
      trigger.focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(focused).toBe("Engineering");
      await userEvent.keyboard("{ArrowRight}{ArrowDown}{ArrowDown} {ArrowDown}{Enter}{Escape}");
      await expect.poll(popup).toBeNull();
      expect(trigger.textContent).toBe("Mobile and Design");
      expect(document.activeElement).toBe(trigger);
    });
  });

  describe.runIf(scripted)("TreeSelect clear button", () => {
    test("shows only while something is chosen, clears it and returns focus", async () => {
      const onValueChange = vi.fn();
      const trigger = mount({
        clearable: true,
        multiple: true,
        defaultValue: ["design"],
        size: "sm",
        onValueChange,
      });
      const { width, height } = clear()!.getBoundingClientRect();
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      await userEvent.click(clear()!);
      expect(onValueChange).toHaveBeenLastCalledWith([], expect.anything());
      expect(trigger.textContent).toBe("Choose a team");
      expect(clear()).toBeNull();
      expect(document.activeElement).toBe(trigger);
      expect(popup()).toBeNull();
    });
  });

  describe.runIf(scripted)("TreeSelect states", () => {
    test("read-only shows every name, does not open and still submits", async () => {
      const { trigger, sent } = mountForm({
        readOnly: true,
        clearable: true,
        multiple: true,
        defaultValue: ["build", "mobile", "design"],
      });
      expect(trigger.textContent).toBe("Build, Mobile, and Design");
      await userEvent.click(trigger);
      expect(document.activeElement).toBe(trigger);
      await userEvent.keyboard("{Enter}{ArrowDown}");
      expect(popup()).toBeNull();
      expect(clear()).toBeNull();
      expect(sent()).toEqual(["build", "mobile", "design"]);
    });

    test("disabled does not open and submits nothing", () => {
      const { form, trigger, sent } = mountForm({
        disabled: true,
        required: true,
        clearable: true,
        defaultValue: "design",
      });
      trigger.click();
      expect(popup()).toBeNull();
      expect(clear()).toBeNull();
      expect(sent()).toEqual([]);
      expect(form.checkValidity()).toBe(true);
    });
  });

  describe.runIf(scripted)("TreeSelect in a form", () => {
    test("submits its value and blocks the form when required and empty", async () => {
      const { form, trigger, sent } = mountForm({ required: true });
      expect(sent()).toEqual([""]);
      expect(form.checkValidity()).toBe(false);
      form.requestSubmit();
      await expect.poll(() => document.activeElement).toBe(trigger);
      await userEvent.keyboard("{ArrowDown}");
      await expect.poll(focused).toBe("Engineering");
      await userEvent.keyboard("d{Enter}");
      await expect.poll(sent).toEqual(["design"]);
      expect(form.checkValidity()).toBe(true);
    });

    test("submits an entry for each of several choices", () => {
      expect(mountForm({ multiple: true, defaultValue: ["build", "design"] }).sent()).toEqual([
        "build",
        "design",
      ]);
      expect(mountForm({ multiple: true }).sent()).toEqual([]);
    });

    test("submits a value that the app gives twice once", () => {
      const problem = vi.spyOn(console, "error").mockImplementation(() => {});
      const { sent } = mountForm({ multiple: true, value: ["build", "design", "build"] });
      expect(sent()).toEqual(["build", "design"]);
      expect(problem).not.toHaveBeenCalled();
      problem.mockRestore();
    });

    test("a form reset goes back to the first choice and reports it", async () => {
      const onValueChange = vi.fn();
      const { form, trigger, sent } = mountForm({ defaultValue: "cloud", onValueChange });
      await userEvent.click(trigger);
      await userEvent.click(label("Design"));
      form.reset();
      await expect.poll(() => trigger.textContent).toBe("Cloud");
      expect(sent()).toEqual(["cloud"]);
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["design", "cloud"]);
    });
  });
}
