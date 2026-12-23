import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/listbox";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { uiSdkContract, type FieldContract, type Render } from "./field.ts";
import { renderMarkup, structure } from "./markup.ts";
import { visibleIn } from "./overlay.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

interface ListboxChoice {
  value: string;
  label: string;
  group?: string;
  disabled?: boolean;
}

export const listboxItems: readonly ListboxChoice[] = [
  { value: "utc", label: "UTC" },
  { value: "cet", label: "Amsterdam" },
  { value: "ist", label: "Kolkata" },
];

export interface ListboxContract extends FieldContract, SpecProps<typeof spec> {
  items?: readonly ListboxChoice[];
  multiple?: boolean;
  name?: string;
  title?: string;
  value?: string | string[] | null;
  defaultValue?: string | string[] | null;
  onValueChange?: (value: string | string[] | null) => void;
}

const label = "Time zone";
const description = "Used for reminders.";
const error = "Choose a time zone.";

const contract = uiSdkContract(new Set(), (node) => node.tag === "textarea");

const cases = (base: Partial<ListboxContract>) =>
  [{}, ...propCases(spec)].map((props) => [JSON.stringify(props), { ...base, ...props }] as const);

const text = (ids: string) => ids.split(" ").map((id) => document.getElementById(id)!.textContent);

export function describeListbox(render: Render<ListboxContract>, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: Partial<ListboxContract> = {}, host = document.createElement("main")) => {
    host.style.background = "var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ label, ...props }, host));
    const list = host.querySelector<HTMLElement>('[role="listbox"]')!;
    const options = () => [...host.querySelectorAll<HTMLElement>('[role="option"]')];
    return {
      root: host.firstElementChild as HTMLElement,
      list,
      options,
      picked: () =>
        options()
          .filter((option) => option.ariaSelected === "true")
          .map((option) => option.textContent),
    };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Listbox in %s mode", (mode) => {
    test.each(cases({ description, error }))("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map(({ id }) => id)).toEqual([]);
    });
  });

  describe("Listbox spec conformance", () => {
    test.each([...cases({}), ...cases({ description }), ...cases({ description, error })])(
      "renders the markup in the spec with %s",
      (_, props) => {
        const { root } = mount(props);
        const expected = document.createElement("div");
        disposers.push(renderMarkup(spec)({ label, ...props }, expected));
        expect(contract(structure(root))).toEqual(contract(structure(expected.firstElementChild!)));
      },
    );

    test("exposes every documented data attribute and CSS variable", () => {
      const { root, list } = mount({ required: true, disabled: true, invalid: true });
      for (const attribute of spec.dataAttributes) expect(root.hasAttribute(attribute)).toBe(true);
      for (const name of spec.cssVars)
        expect(getComputedStyle(list).getPropertyValue(name)).not.toBe("");
    });
  });

  describe("Listbox behavior", () => {
    test("names the list with its label and describes it with help text, then the error", () => {
      const { list } = mount({ description, error });
      expect(text(list.getAttribute("aria-labelledby")!)).toEqual([label]);
      expect(text(list.getAttribute("aria-describedby")!)).toEqual([description, error]);
      expect(mount().list.hasAttribute("aria-describedby")).toBe(false);
    });

    test("forwards class to the root and native attributes to the list", () => {
      const { root, list } = mount({ class: "app-zone", title: "Zones" });
      expect(root.classList.contains("app-zone")).toBe(true);
      expect(list.title).toBe("Zones");
    });

    test("meets the 24 by 24 CSS pixel target size", () => {
      for (const option of mount().options()) {
        const { width, height } = option.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });

    test.runIf(server.browser === "chromium")(
      "keeps a visible boundary in forced colors",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const style = getComputedStyle(mount().list);
          expect(style.borderTopStyle).toBe("solid");
          expect(Number.parseFloat(style.borderTopWidth)).toBeGreaterThanOrEqual(1);
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });

  describe.runIf(scripted)("Listbox choice", () => {
    test.each(["light", "dark"])("passes axe with choices and groups in %s", async (mode) => {
      document.body.dataset.mode = mode;
      mount({
        multiple: true,
        defaultValue: ["cet"],
        items: listboxItems.map((item) => ({ ...item, group: "Common" })),
      });
      const { violations } = await axe.run(document.body);
      expect(violations.map(({ id }) => id)).toEqual([]);
      expect(
        text(document.querySelector('[role="group"]')!.getAttribute("aria-labelledby")!),
      ).toEqual(["Common"]);
    });

    test("moves the choice with the arrow keys and by typing a name", async () => {
      const onValueChange = vi.fn();
      const { picked } = mount({ defaultValue: "utc", onValueChange });
      await userEvent.tab();
      await userEvent.keyboard("{ArrowDown}");
      expect(picked()).toEqual(["Amsterdam"]);
      await userEvent.keyboard("k");
      expect(picked()).toEqual(["Kolkata"]);
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["cet", "ist"]);
    });

    test("is one tab stop", async () => {
      mount();
      const after = document.body.appendChild(document.createElement("button"));
      await userEvent.tab();
      expect(document.activeElement!.textContent).toBe("UTC");
      await userEvent.tab();
      expect(document.activeElement).toBe(after);
    });

    test("turns options on and off by themselves with multiple", async () => {
      const { options, picked } = mount({ multiple: true, defaultValue: ["utc"] });
      await userEvent.click(options()[2]!);
      expect(picked()).toEqual(["UTC", "Kolkata"]);
      await userEvent.keyboard("{ArrowUp} ");
      expect(picked()).toEqual(["UTC", "Amsterdam", "Kolkata"]);
      await userEvent.click(options()[0]!);
      expect(picked()).toEqual(["Amsterdam", "Kolkata"]);
    });

    test("skips disabled options", async () => {
      const { options, picked } = mount({
        items: listboxItems.map((item) => ({ ...item, disabled: item.value === "cet" })),
        defaultValue: "utc",
      });
      await userEvent.click(options()[1]!, { force: true });
      expect(picked()).toEqual(["UTC"]);
      options()[0]!.focus();
      await userEvent.keyboard("{ArrowDown}");
      expect(picked()).toEqual(["Kolkata"]);
    });

    test("moves focus into the list from its label", async () => {
      const { root, options } = mount({ defaultValue: "cet" });
      await userEvent.click(root.querySelector(".culmen-field__label")!);
      expect(document.activeElement).toBe(options()[1]);
    });

    test("stays as given while controlled", async () => {
      const onValueChange = vi.fn();
      const { options, picked } = mount({ value: "utc", onValueChange });
      await userEvent.click(options()[2]!);
      expect(onValueChange).toHaveBeenCalledWith("ist", expect.anything());
      expect(picked()).toEqual(["UTC"]);
    });

    test("submits its value, resets, and blocks submission when required and empty", async () => {
      const form = document.createElement("form");
      const { options, picked } = mount({ name: "zone", required: true }, form);
      expect(form.checkValidity()).toBe(false);
      await userEvent.click(options()[1]!);
      expect(form.checkValidity()).toBe(true);
      expect(new FormData(form).get("zone")).toBe("cet");
      form.reset();
      await expect.poll(picked).toEqual([]);
    });

    test("scrolls a long list to the picked option", async () => {
      const { list, options } = mount({
        items: Array.from({ length: 60 }, (_, index) => ({
          value: `${index}`,
          label: `Zone ${index}`,
        })),
        defaultValue: "50",
      });
      await expect.poll(() => visibleIn(options()[50]!, list)).toBe(true);
      expect(visibleIn(options()[0]!, list)).toBe(false);
    });
  });
}
