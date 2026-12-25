import type { ChangeDetails, Scope } from "@culmen/core";
import spec from "@culmen/core/specs/scope-switcher";
import { describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { describeStatic, type StaticContract } from "./static.ts";

export interface ScopeSwitcherContract extends StaticContract<typeof spec> {
  scopes?: readonly Scope[];
  value?: string | null;
  createLabel?: string;
  onCreate?: () => void;
  onValueChange?: (value: string, details: ChangeDetails) => void;
}

export type Render = (props: ScopeSwitcherContract, container: HTMLElement) => () => void;

export const scopesFixture: readonly Scope[] = [
  { value: "acme", label: "Acme Inc", description: "Enterprise" },
  { value: "north", label: "Northwind", description: "Team", group: "Partners" },
  { value: "sao", label: "São Studio", description: "Free", group: "Partners" },
  { value: "old", label: "Old Co", disabled: true },
];

const many: readonly Scope[] = [
  ...scopesFixture,
  ...["A", "B", "C", "D"].map((letter) => ({ value: letter, label: `Company ${letter}` })),
];

const list = () => document.querySelector<HTMLElement>('[role="listbox"]');

const options = () =>
  [...document.querySelectorAll<HTMLElement>('[role="option"]')].filter(
    (option) => option.offsetHeight > 0,
  );

const names = () =>
  options().map(
    (option) =>
      option.querySelector(".culmen-scope-switcher__name")?.textContent ?? option.textContent,
  );

const textWidth = (button: HTMLElement) =>
  button.querySelector<HTMLElement>(".culmen-scope-switcher__text")!.offsetWidth;

const shownName = (button: HTMLElement) =>
  button.querySelector(".culmen-scope-switcher__name")!.textContent;

export function describeScopeSwitcher(render: Render, { scripted = true } = {}) {
  const mount = describeStatic<typeof spec, ScopeSwitcherContract>(
    spec,
    render,
    {},
    renderMarkup(spec),
  );

  const mountInIconSidebar = (props: ScopeSwitcherContract = {}) => {
    const sidebar = document.createElement("nav");
    sidebar.className = "culmen-sidebar";
    sidebar.dataset.state = "collapsed";
    sidebar.dataset.collapsible = "icon";
    document.body.append(sidebar);
    return mount({ size: "lg", ...props }, sidebar);
  };

  const openWith = async (props: ScopeSwitcherContract = {}) => {
    const button = mount(props);
    button.focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(list).not.toBeNull();
    return button;
  };

  describe("ScopeSwitcher", () => {
    test("names the button by its level and the current scope, also when compact", async () => {
      for (const compact of [false, true]) {
        const button = mount({ compact });
        await expect.element(button).toHaveAccessibleName("Organization: Acme Inc");
        expect(textWidth(button) > 1).toBe(!compact);
        expect(button.getBoundingClientRect().width).toBeGreaterThanOrEqual(24);
        expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
      }
    });

    test("shows the description only at the large size", () => {
      expect(
        spec.props.size.type.filter(
          (size) =>
            mount({ size }).querySelector<HTMLElement>(".culmen-scope-switcher__description")!
              .offsetHeight > 0,
        ),
      ).toEqual(["lg"]);
    });

    test("shows only its logo in a sidebar collapsed to icons", async () => {
      const button = mountInIconSidebar();
      expect(textWidth(button)).toBe(1);
      expect(
        button.querySelector<HTMLElement>(".culmen-scope-switcher__logo")!.offsetWidth,
      ).toBeGreaterThanOrEqual(24);
      await expect.element(button).toHaveAccessibleName(/^Organization: Acme Inc/);
    });
  });

  describe.runIf(scripted)("ScopeSwitcher behavior", () => {
    test("switches by keyboard and returns focus", async () => {
      const onValueChange = vi.fn();
      const button = await openWith({ onValueChange });
      expect(button.getAttribute("aria-expanded")).toBe("true");
      expect(document.querySelector('[aria-selected="true"]')!.textContent).toContain("Acme Inc");
      expect(document.querySelectorAll('[role="group"] [role="option"]')).toHaveLength(2);
      await expect.poll(() => list()!.contains(document.activeElement)).toBe(true);
      await userEvent.keyboard("{ArrowDown}{Enter}");
      expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["north"]);
      await expect.poll(list).toBeNull();
      expect(shownName(button)).toBe("Northwind");
      expect(document.activeElement).toBe(button);
    });

    test("opens and closes by pointer, and closes with Escape", async () => {
      const button = mount();
      await userEvent.click(button);
      await expect.poll(list).not.toBeNull();
      await userEvent.click(button, { force: true });
      await expect.poll(list).toBeNull();
      await userEvent.click(button);
      await expect.poll(list).not.toBeNull();
      await userEvent.keyboard("{Escape}");
      await expect.poll(list).toBeNull();
      expect(document.activeElement).toBe(button);
    });

    test("searches a longer list by name without accents and by group, without the create choice", async () => {
      await openWith({ scopes: many, onCreate: () => {}, createLabel: "Create organization" });
      const search = document.querySelector<HTMLInputElement>(".culmen-select__search")!;
      await expect.poll(() => document.activeElement).toBe(search);
      await userEvent.keyboard("sao");
      await expect.poll(names).toEqual(["São Studio"]);
      await userEvent.clear(search);
      await userEvent.keyboard("partners");
      await expect.poll(names).toEqual(["Northwind", "São Studio"]);
      await userEvent.clear(search);
      await userEvent.keyboard("nothing");
      await expect.poll(names).toEqual([]);
      const separator = document.querySelector<HTMLElement>(".culmen-scope-switcher__separator");
      expect(separator?.offsetHeight ?? 0).toBe(0);
      expect(document.querySelector(".culmen-select__empty")!.textContent).toBe("Nothing matches");
      await userEvent.clear(search);
      await expect.poll(() => names().length).toBeGreaterThan(1);
      await userEvent.keyboard("create");
      await expect
        .poll(() => document.querySelector(".culmen-select__empty")?.textContent)
        .toBe("Nothing matches");
    });

    test("keeps its arrows in a sidebar collapsed to icons when there is no logo", () => {
      for (const props of [{ value: "gone", size: "md" }, { compact: true }] as const) {
        const button = mountInIconSidebar(props);
        expect(getComputedStyle(button, "::after").display).not.toBe("none");
        expect(button.offsetWidth).toBeGreaterThanOrEqual(24);
      }
    });

    test("shows the names in the list of a sidebar collapsed to icons", async () => {
      await userEvent.click(mountInIconSidebar());
      await expect.poll(() => options().length).toBe(scopesFixture.length);
      for (const name of document.querySelectorAll<HTMLElement>(
        '[role="option"] .culmen-scope-switcher__text',
      ))
        expect(name.offsetWidth).toBeGreaterThan(24);
    });

    test("creates a scope without changing the current one", async () => {
      const onCreate = vi.fn();
      const onValueChange = vi.fn();
      const button = await openWith({ onCreate, onValueChange });
      await userEvent.click(options().at(-1)!);
      expect(onCreate).toHaveBeenCalledTimes(1);
      expect(onValueChange).not.toHaveBeenCalled();
      await expect.poll(list).toBeNull();
      expect(shownName(button)).toBe("Acme Inc");
    });

    test("shows no choice when the value is not among the scopes", async () => {
      const button = mount({ value: "gone" });
      await expect.element(button).toHaveAccessibleName("Organization: Choose one");
    });

    test("keeps the scope when the app refuses the change", async () => {
      const button = await openWith({ onValueChange: (_, details) => details.cancel() });
      await userEvent.click(options()[1]!);
      expect(shownName(button)).toBe("Acme Inc");
    });
  });
}
