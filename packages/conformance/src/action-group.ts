import spec from "@culmen/core/specs/action-group";
import { describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { describeStatic, type StaticContract } from "./static.ts";

export const actionGroupFixture = [
  { value: "import", label: "Import", icon: "upload" },
  { value: "help", label: "Help", icon: "help", labelHidden: true },
  { value: "new", label: "New order", icon: "add", primary: true },
] as const;

export interface ActionContract {
  value: string;
  label: string;
  icon?: "upload" | "help" | "add";
  labelHidden?: boolean;
  primary?: boolean;
  keys?: string;
  disabled?: boolean;
}

export type ActionGroupContract = StaticContract<typeof spec> & {
  actions?: readonly ActionContract[];
  onAction?: (value: string) => void;
};

export type Render = (props: ActionGroupContract, container: HTMLElement) => () => void;

const isShown = (element: HTMLElement) => getComputedStyle(element).display !== "none";

const nameOf = (button: HTMLElement) => button.getAttribute("aria-label") ?? button.textContent;

const buttons = (root: Element) => [...root.querySelectorAll<HTMLElement>("button")];

const shownActions = (root: Element) => buttons(root).filter(isShown).map(nameOf);

const moreOf = (root: Element) => root.querySelector<HTMLElement>(".culmen-action-group__more");

const options = () => [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')];

const place = (inlineSize: string, containerType = "inline-size") => {
  const host = document.createElement("main");
  Object.assign(host.style, { inlineSize, containerType });
  return host;
};

export function describeActionGroup(render: Render, { scripted = true } = {}) {
  const mount = describeStatic(spec, render, {}, renderMarkup(spec));
  const mountAt = (inlineSize: string, props: ActionGroupContract = {}) =>
    mount(props, place(inlineSize));

  describe("ActionGroup", () => {
    test("shows every action in a wide place", () => {
      expect(shownActions(mountAt("48rem"))).toEqual(["Import", "Help", "New order"]);
    });

    test("keeps only the main action and More in a narrow place", () => {
      expect(shownActions(mountAt("22rem"))).toEqual(["New order", "More actions"]);
    });

    test("folds by the nearest container, and never without one", () => {
      const outer = place("70rem");
      const inner = outer.appendChild(place("22rem"));
      document.body.append(outer);
      expect(moreOf(mount({}, inner))).toSatisfy(isShown);
      expect(moreOf(mount({}, place("22rem", "normal")))).not.toSatisfy(isShown);
    });

    test("is as wide as its buttons in a row", () => {
      const host = place("48rem");
      host.style.display = "flex";
      const root = mount({}, host);
      const [first, , last] = buttons(root).map((button) => button.getBoundingClientRect());
      expect(root.getBoundingClientRect().width).toBeCloseTo(last!.right - first!.left, 0);
    });
  });

  describe.runIf(scripted)("ActionGroup behavior", () => {
    test("reports the pressed action, and nothing for one that is disabled", async () => {
      const onAction = vi.fn();
      const root = mountAt("48rem", {
        onAction,
        actions: [
          { value: "import", label: "Import", disabled: true },
          { value: "new", label: "New order", primary: true },
        ],
      });
      const [disabled, ready] = buttons(root);
      disabled!.click();
      expect(disabled!.getAttribute("aria-disabled")).toBe("true");
      expect(onAction).not.toHaveBeenCalled();
      await userEvent.click(ready!);
      expect(onAction).toHaveBeenCalledExactlyOnceWith("new");
    });

    test("runs a folded action from More and returns focus to it", async () => {
      const onAction = vi.fn();
      const root = mountAt("22rem", { onAction });
      const more = moreOf(root)!;
      more.focus();
      await userEvent.keyboard("{Enter}");
      await expect
        .poll(() => options().map(({ textContent }) => textContent), { timeout: 10_000 })
        .toEqual(["Import", "Help"]);
      await expect.poll(() => document.activeElement).toBe(options()[0]);
      await userEvent.keyboard("{ArrowDown}{Enter}");
      expect(onAction).toHaveBeenCalledExactlyOnceWith("help");
      await expect.poll(() => document.activeElement).toBe(more);
    });

    test("keeps a single other action as a button in a narrow place", () => {
      const root = mountAt("22rem", {
        actions: [
          { value: "refresh", label: "Refresh" },
          { value: "new", label: "New", primary: true },
        ],
      });
      expect(shownActions(root)).toEqual(["Refresh", "New"]);
      expect(moreOf(root)).toBeNull();
    });

    test("tells screen readers the shortcut of an action", () => {
      const root = mountAt("48rem", {
        actions: [
          { value: "help", label: "Help", icon: "help", labelHidden: true, keys: "?" },
          { value: "new", label: "New", keys: "c" },
        ],
      });
      expect(
        [...root.querySelectorAll(".culmen-action-group__action")].map((button) =>
          button.getAttribute("aria-keyshortcuts"),
        ),
      ).toEqual(["?", "C"]);
    });

    test("keeps the shortcut of an action that moved into More", async () => {
      const root = mountAt("20rem", {
        actions: [
          { value: "help", label: "Help", keys: "?" },
          { value: "refresh", label: "Refresh", keys: "r" },
        ],
      });
      await userEvent.click(moreOf(root)!);
      await expect
        .poll(() =>
          Array.from(document.querySelectorAll('[role="menuitem"]'), (item) =>
            item.getAttribute("aria-keyshortcuts"),
          ),
        )
        .toEqual(["?", "R"]);
    });
  });
}
