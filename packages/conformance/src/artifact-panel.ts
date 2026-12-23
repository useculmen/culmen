import spec from "@culmen/core/specs/artifact-panel";
import type { ArtifactRow, ChangeDetails } from "@culmen/core";
import { describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { describeStatic, type StaticContract } from "./static.ts";

export const artifactFixture: readonly ArtifactRow[] = [
  {
    id: "notes",
    title: "Release notes for 2.4",
    kind: "document",
    versions: [{ version: 1 }, { version: 2, note: "Adds the fixes" }, { version: 3 }],
    views: [
      { value: "preview", label: "Preview" },
      { value: "source", label: "Source" },
    ],
  },
  { id: "retry", title: "retry.ts", kind: "code", versions: [{ version: 1, status: "failed" }] },
];

export const artifactActionsFixture = [
  { value: "copy", label: "Copy" },
  { value: "download", label: "Download" },
] as const;

export const artifactContentFixture = "Uploads stop retrying after three attempts.";

type OnChange<T> = (value: T, details: ChangeDetails) => void;

export type ArtifactPanelContract = StaticContract<typeof spec> & {
  onValueChange?: OnChange<string | null>;
  onVersionChange?: OnChange<number | null>;
  onViewChange?: OnChange<string | null>;
  onOpenChange?: OnChange<boolean>;
  onAction?: (action: string, shown: object) => void;
};

export type Render = (props: ArtifactPanelContract, container: HTMLElement) => () => void;

const part = (root: Element, name: string) =>
  root.querySelector<HTMLElement>(`.culmen-artifact-panel__${name}`)!;

const parts = (root: Element, name: string) => [
  ...root.querySelectorAll<HTMLElement>(`.culmen-artifact-panel__${name}`),
];

const tabs = (root: Element) => [...root.querySelectorAll<HTMLElement>('[role="tab"]')];

const menu = () => document.querySelector<HTMLElement>('[role="menu"]');

const options = () => [
  ...document.querySelectorAll<HTMLElement>('[role="menuitemradio"], [role="menuitem"]'),
];

const expectOptions = (count: number) =>
  expect.poll(() => options().length, { timeout: 10_000 }).toBe(count);

const isShown = (element: HTMLElement) => getComputedStyle(element).display !== "none";

export function describeArtifactPanel(render: Render, { scripted = true } = {}) {
  const mount = describeStatic(spec, render, {}, renderMarkup(spec));
  const mountAt = (inlineSize: string, props: ArtifactPanelContract = {}) => {
    const root = mount(props);
    root.parentElement!.style.inlineSize = inlineSize;
    root.parentElement!.style.blockSize = "20rem";
    return root;
  };

  describe("ArtifactPanel", () => {
    test("is a region named by the title of the artifact, and no dialog", () => {
      const root = mount();
      expect(root.localName).toBe("section");
      expect(root.closest("[aria-modal], dialog")).toBeNull();
      expect(document.getElementById(root.getAttribute("aria-labelledby")!)!.textContent).toBe(
        "Release notes for 2.4",
      );
    });

    test("says the kind, the version and that a newer one exists in words", () => {
      const root = mount();
      expect(part(root, "kind").textContent).toBe("Document");
      expect(part(root, "version").textContent).toBe("Version 2");
      expect(part(root, "older-text").textContent).toBe(
        "You are reading version 2. Version 3 is the newest.",
      );
      expect(part(root, "version").getAttribute("aria-describedby")).toBe(
        part(root, "older-text").id,
      );
    });

    test("ties the selected view to the content", () => {
      const root = mount();
      const [selected, other] = tabs(root);
      expect(selected!.getAttribute("aria-selected")).toBe("true");
      expect(selected!.getAttribute("aria-controls")).toBe(part(root, "viewport").id);
      expect(part(root, "viewport").getAttribute("aria-labelledby")).toBe(selected!.id);
      expect([selected!.tabIndex, other!.tabIndex]).toEqual([0, -1]);
    });

    test("fills its parent and scrolls only the content", () => {
      const root = mountAt("40rem");
      part(root, "content").style.blockSize = "80rem";
      expect(root.clientHeight).toBe(root.parentElement!.clientHeight);
      expect(root.scrollHeight).toBe(root.clientHeight);
      expect(part(root, "viewport").scrollHeight).toBeGreaterThan(
        part(root, "viewport").clientHeight,
      );
    });

    test("shows its actions in a wide panel and one button for them in a narrow one", () => {
      const wide = mountAt("40rem");
      expect(parts(wide, "action").map(isShown)).toEqual([true, true]);
      expect(isShown(part(wide, "more"))).toBe(false);
      const narrow = mountAt("18rem");
      expect(parts(narrow, "action").map(isShown)).toEqual([false, false]);
      expect(isShown(part(narrow, "more"))).toBe(true);
    });

    test("keeps every control inside a phone screen", () => {
      const root = mountAt("18rem");
      part(root, "title").textContent = "x".repeat(200);
      const edge = root.getBoundingClientRect().right;
      const outside = [...root.querySelectorAll("button")]
        .filter(isShown)
        .filter((button) => button.getBoundingClientRect().right > edge);
      expect(outside).toEqual([]);
      expect(root.scrollWidth).toBe(root.clientWidth);
    });

    test("shows a focus ring on the content and on the list of artifacts", () => {
      const root = mount();
      for (const name of ["viewport", "switch"]) {
        part(root, name).focus({ focusVisible: true });
        expect(getComputedStyle(part(root, name)).outlineStyle).toBe("solid");
      }
    });
  });

  describe.runIf(scripted)("ArtifactPanel behavior", () => {
    test.each(["{Enter}", " ", "{ArrowDown}"])(
      "opens the list of artifacts with the key %j and picks one",
      async (key) => {
        const onValueChange = vi.fn();
        const root = mount({ onValueChange });
        part(root, "switch").focus();
        await userEvent.keyboard(key);
        await expectOptions(2);
        expect(options().map((option) => option.textContent)).toEqual([
          "Release notes for 2.4Document",
          "retry.tsCode · Not finished",
        ]);
        await expect.poll(() => menu()!.contains(document.activeElement)).toBe(true);
        await userEvent.keyboard("{End}{Enter}");
        await expect.poll(() => part(root, "title").textContent).toBe("retry.ts");
        expect(onValueChange).toHaveBeenCalledExactlyOnceWith(
          "retry",
          expect.objectContaining({ reason: "item-press", source: "keyboard" }),
        );
        await expect.poll(() => document.activeElement).toBe(part(root, "switch"));
      },
    );

    test("Escape closes a list and changes nothing", async () => {
      const onVersionChange = vi.fn();
      const root = mount({ onVersionChange });
      part(root, "version").focus();
      await userEvent.keyboard("{Enter}");
      await expectOptions(3);
      await userEvent.keyboard("{Escape}");
      await expect.poll(menu).toBeNull();
      expect(document.activeElement).toBe(part(root, "version"));
      expect(onVersionChange).not.toHaveBeenCalled();
    });

    test("steps through the versions and keeps focus at the end", async () => {
      const onVersionChange = vi.fn();
      const root = mount({ onVersionChange });
      const [previous, next] = parts(root, "step");
      next!.focus();
      await userEvent.keyboard("{Enter}{Enter}");
      await expect.poll(() => part(root, "version").textContent).toBe("Version 3");
      expect(part(root, "older")).toBeNull();
      expect(next!.getAttribute("aria-disabled")).toBe("true");
      expect(document.activeElement).toBe(next);
      await userEvent.click(previous!);
      expect(onVersionChange.mock.calls.map(([version, { reason }]) => [version, reason])).toEqual([
        [3, "next-press"],
        [2, "previous-press"],
      ]);
    });

    test("lists the versions from the newest, with what the app says about each", async () => {
      const root = mount();
      await userEvent.click(part(root, "version"));
      await expectOptions(3);
      expect(options().map((option) => option.textContent)).toEqual([
        "Version 3Newest",
        "Version 2Adds the fixes",
        "Version 1",
      ]);
      expect(options().map((option) => option.getAttribute("aria-checked"))).toEqual([
        "false",
        "true",
        "false",
      ]);
      await userEvent.click(options()[2]!);
      await expect.poll(() => part(root, "version").textContent).toBe("Version 1");
    });

    test("one press returns to the newest version and focus stays in the panel", async () => {
      const root = mount();
      part(root, "show-newest").focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => part(root, "version").textContent).toBe("Version 3");
      await expect.poll(() => document.activeElement).toBe(part(root, "viewport"));
    });

    test.each([
      ["ltr", "ArrowRight", "ArrowLeft"],
      ["rtl", "ArrowLeft", "ArrowRight"],
    ])("arrow keys, Home and End move between views in %s", async (dir, forward, back) => {
      const onViewChange = vi.fn();
      const root = mount({ onViewChange });
      root.parentElement!.dir = dir;
      const [first, last] = tabs(root);
      first!.focus();
      for (const [key, target] of [
        [forward, last],
        [forward, first],
        [back, last],
        ["Home", first],
        ["End", last],
      ] as const) {
        await userEvent.keyboard(`{${key}}`);
        expect(document.activeElement).toBe(target);
        await expect.poll(() => target!.getAttribute("aria-selected")).toBe("true");
      }
      expect(onViewChange).toHaveBeenCalledTimes(5);
    });

    test("runs an action from its button and from the menu, with what is shown", async () => {
      const onAction = vi.fn();
      const shown = { id: "notes", version: 2, view: "preview" };
      const root = mountAt("40rem", { onAction });
      await userEvent.click(parts(root, "action")[0]!);
      expect(onAction).toHaveBeenLastCalledWith("copy", shown);
      root.parentElement!.style.inlineSize = "18rem";
      part(root, "more").focus();
      await userEvent.keyboard("{Enter}");
      await expectOptions(2);
      await expect.poll(() => menu()!.contains(document.activeElement)).toBe(true);
      await userEvent.keyboard("{ArrowDown}{Enter}");
      await expect.poll(() => onAction.mock.lastCall).toEqual(["download", shown]);
    });

    test("closes, and says so", async () => {
      const onOpenChange = vi.fn();
      const root = mount({ onOpenChange });
      await userEvent.click(part(root, "close"));
      await expect.poll(() => root.isConnected).toBe(false);
      expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(
        false,
        expect.objectContaining({ reason: "close-press", source: "mouse" }),
      );
    });
  });
}
