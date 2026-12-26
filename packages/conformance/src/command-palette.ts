import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/command-palette";
import { renderMarkup } from "./markup.ts";
import { animationsDone, button, expectNoAxeViolations, isOpen, settle, shape } from "./overlay.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export const commandPaletteItems = [
  {
    type: "group",
    label: "Navigation",
    items: [
      { value: "home", label: "Go home", shortcut: "mod+h" },
      { value: "settings", label: "Open settings" },
    ],
  },
  { type: "separator" },
  {
    value: "theme",
    label: "Change theme",
    items: [
      { value: "dark", label: "Dark" },
      { value: "light", label: "Light" },
    ],
  },
  { value: "delete", label: "Delete project", disabled: true },
] as const;

export interface CommandPaletteContract {
  class?: string;
  id?: string;
  "data-testid"?: string;
  defaultOpen?: boolean;
  shortcut?: string;
  onAction?: (value: string) => void;
}

export type Render = (props: CommandPaletteContract, container: HTMLElement) => () => void;

export const renderCommandPaletteMarkup: Render = (props, container) => {
  const { defaultOpen, ...given } = props;
  const dispose = renderMarkup(spec)(given, container);
  if (defaultOpen) container.querySelector<HTMLElement>(".culmen-command-palette")!.showPopover();
  return dispose;
};

const palette = () => document.querySelector<HTMLElement>(".culmen-command-palette");
const visible = () =>
  [...document.querySelectorAll<HTMLElement>('[role="option"]:not([hidden])')].map(
    (option) => option.firstChild!.textContent,
  );

export function describeCommandPalette(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = async (props: CommandPaletteContract = {}) => {
    const host = document.createElement("div");
    document.body.append(host);
    disposers.push(render(props, host));
    await settle();
    return host;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("CommandPalette in %s mode", (mode) => {
    test("passes axe while open", async () => {
      document.body.dataset.mode = mode;
      await mount({ defaultOpen: true });
      await expectNoAxeViolations();
    });
  });

  describe("CommandPalette spec conformance", () => {
    test("renders the markup in the spec", async () => {
      await mount({ defaultOpen: true });
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({}, expected));
      expect(shape(palette()!, spec)).toEqual(shape(expected.firstElementChild!, spec));
    });

    test("defines every documented CSS variable", async () => {
      await mount({ defaultOpen: true });
      const style = getComputedStyle(palette()!);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe.runIf(scripted)("CommandPalette behavior", () => {
    test("forwards an id and data attributes to the palette", async () => {
      await mount({ id: "app-palette", "data-testid": "part", defaultOpen: true });
      expect([palette()!.id, palette()!.dataset["testid"]]).toEqual(["app-palette", "part"]);
    });

    test("opens with its shortcut, runs the highlighted command, closes and returns focus", async () => {
      const onAction = vi.fn();
      const host = await mount({ shortcut: "mod+k", onAction });
      const before = host.appendChild(button("Before"));
      before.focus();
      expect(isOpen(palette())).toBe(false);
      await userEvent.keyboard("{Control>}k{/Control}");
      await settle();
      expect(isOpen(palette())).toBe(true);
      expect(document.activeElement?.getAttribute("role")).toBe("combobox");
      await userEvent.keyboard("{ArrowDown}{Enter}");
      await settle();
      await animationsDone();
      expect(onAction).toHaveBeenCalledWith("settings");
      expect(isOpen(palette())).toBe(false);
      expect(document.activeElement).toBe(before);
    });

    test("closes with its shortcut, and Escape clears the text before it closes", async () => {
      await mount({ shortcut: "mod+k" });
      await userEvent.keyboard("{Control>}k{/Control}");
      await settle();
      expect(isOpen(palette())).toBe(true);
      await userEvent.keyboard("{Control>}k{/Control}");
      await settle();
      await animationsDone();
      expect(isOpen(palette())).toBe(false);
      await userEvent.keyboard("{Control>}k{/Control}");
      await settle();
      await userEvent.keyboard("se{Escape}");
      expect(document.querySelector<HTMLInputElement>('[role="combobox"]')!.value).toBe("");
      expect(isOpen(palette())).toBe(true);
      await userEvent.keyboard("{Escape}");
      await settle();
      await animationsDone();
      expect(isOpen(palette())).toBe(false);
    });

    test("ranks commands as the user types and says so when nothing matches", async () => {
      await mount({ defaultOpen: true });
      await userEvent.keyboard("settings");
      expect(visible()).toEqual(["Open settings"]);
      await userEvent.keyboard("xyz");
      expect(visible()).toEqual([]);
      expect(document.querySelector('[role="status"]')!.textContent).not.toBe("");
    });

    test("opens a page of sub-commands and goes back with Backspace", async () => {
      const onAction = vi.fn();
      await mount({ defaultOpen: true, onAction });
      await userEvent.keyboard("theme{Enter}");
      expect(visible()).toEqual(["Dark", "Light"]);
      expect(onAction).not.toHaveBeenCalled();
      await userEvent.keyboard("{Backspace}");
      expect(visible()).toContain("Change theme");
    });

    test("never runs a disabled command", async () => {
      const onAction = vi.fn();
      await mount({ defaultOpen: true, onAction });
      await userEvent.keyboard("delete");
      expect(visible()).toEqual(["Delete project"]);
      await userEvent.keyboard("{Enter}");
      expect(onAction).not.toHaveBeenCalled();
      expect(isOpen(palette())).toBe(true);
    });

    test("opens and closes with no animation", async () => {
      await mount({ defaultOpen: true });
      for (const pseudo of [undefined, "::backdrop"])
        expect(getComputedStyle(palette()!, pseudo).transitionDuration).toBe("0s");
    });

    test("shows each command's shortcut", async () => {
      await mount({ defaultOpen: true });
      expect(document.querySelector(".culmen-command-palette__shortcut")!.textContent).toContain(
        "H",
      );
    });

    test("closes with Escape on the first page", async () => {
      await mount({ defaultOpen: true });
      await userEvent.keyboard("{Escape}");
      await settle();
      await animationsDone();
      expect(isOpen(palette())).toBe(false);
    });
  });

  describe("CommandPalette in forced colors", () => {
    test.runIf(server.browser === "chromium")("marks the highlighted command", async () => {
      await commands.emulateForcedColors(true);
      try {
        await mount({ defaultOpen: true });
        const highlighted = document.querySelector<HTMLElement>("[data-highlighted]")!;
        expect(getComputedStyle(highlighted).outlineStyle).toBe("solid");
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
