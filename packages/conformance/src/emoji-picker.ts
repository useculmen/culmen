import type { ChangeDetails, Emoji, SkinTone } from "@culmen/core";
import spec from "@culmen/core/specs/emoji-picker";
import { describe, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { renderMarkup } from "./markup.ts";
import { expectNoAxeViolations } from "./overlay.ts";
import { describeStatic, type StaticContract } from "./static.ts";

export interface EmojiPickerContract extends StaticContract<typeof spec> {
  custom?: readonly Emoji[];
  recent?: readonly string[];
  defaultSkinTone?: SkinTone;
  onSkinToneChange?: (skinTone: SkinTone, details: ChangeDetails) => void;
  onSelect?: (emoji: Emoji, details: ChangeDetails) => void;
}

export type Render = (props: EmojiPickerContract, container: HTMLElement) => () => void;

const grid = () => document.querySelector<HTMLElement>(".culmen-emoji-picker__grid");
const search = () => document.querySelector<HTMLInputElement>(".culmen-emoji-picker__search")!;
const cells = () => [...document.querySelectorAll<HTMLElement>("[role=gridcell]")];
const names = () => cells().map((cell) => cell.getAttribute("aria-label"));
const cell = (name: string) =>
  document.querySelector<HTMLElement>(`[role=gridcell][aria-label="${name}"]`);
const active = () =>
  document.getElementById(search().getAttribute("aria-activedescendant") ?? "none");
const button = (label: string) =>
  document.querySelector<HTMLElement>(`button[aria-label="${label}"]`)!;

const shipIt: Emoji = {
  character: ":ship-it:",
  name: "Ship it",
  words: "release launch",
  image: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E",
};

export function describeEmojiPicker(render: Render, { scripted = true } = {}) {
  const mount = describeStatic<typeof spec, EmojiPickerContract>(
    spec,
    render,
    {},
    renderMarkup(spec),
  );

  const openWith = async (props: EmojiPickerContract = {}) => {
    const trigger = mount(props);
    trigger.focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => cells().length).toBeGreaterThan(0);
    await expect.poll(() => document.activeElement).toBe(search());
    return trigger;
  };

  describe.runIf(scripted)("EmojiPicker behavior", () => {
    test("searches, picks the first match with Enter and returns focus", async () => {
      const onSelect = vi.fn();
      const trigger = await openWith({ onSelect });
      expect(active()).toBeNull();
      await userEvent.keyboard("tada");
      await expect.poll(() => active()?.getAttribute("aria-label")).toBe("party popper");
      await userEvent.keyboard("{Enter>12/}");
      expect(onSelect.mock.calls.map(([{ character }]) => character)).toEqual(["🎉"]);
      await expect.poll(grid).toBeNull();
      expect(document.activeElement).toBe(trigger);
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
    });

    test("starts an empty search when it opens again while it still closes", async () => {
      const slow = document.head.appendChild(document.createElement("style"));
      slow.textContent = `
        .culmen-emoji-picker__panel { opacity: 1; transition: opacity 1s !important }
        .culmen-emoji-picker__panel[data-ending-style] { opacity: 0 !important }
      `;
      const onSelect = vi.fn();
      const trigger = await openWith({ onSelect });
      await userEvent.keyboard("pizza{Enter}");
      expect(grid()).not.toBeNull();
      await userEvent.click(trigger);
      await expect.poll(() => document.activeElement === search()).toBe(true);
      expect(search().value).toBe("");
      await userEvent.keyboard("tada{Enter}");
      expect(onSelect.mock.calls.map(([{ character }]) => character)).toEqual(["🍕", "🎉"]);
      slow.remove();
    });

    test("says when nothing matches and picks nothing", async () => {
      const onSelect = vi.fn();
      await openWith({ onSelect });
      await userEvent.keyboard("zzzz{Enter}");
      await expect
        .poll(() => document.querySelector(".culmen-emoji-picker__empty")!.textContent)
        .toBe("No emoji matches");
      expect(onSelect).not.toHaveBeenCalled();
      await userEvent.keyboard("{Escape}");
    });

    test("moves through the grid by arrow and keeps the marked emoji in view", async () => {
      await openWith();
      const columns = Number(grid()!.getAttribute("aria-colcount"));
      expect(columns).toBeGreaterThan(5);
      const shown = names();
      await userEvent.keyboard("{ArrowDown}{ArrowRight}");
      expect(active()!.getAttribute("aria-label")).toBe(shown[1]);
      await userEvent.keyboard("{ArrowDown}");
      expect(active()!.getAttribute("aria-label")).toBe(shown[1 + columns]);
      await userEvent.keyboard("{ArrowDown>30/}");
      const box = grid()!.getBoundingClientRect();
      await expect.poll(active).not.toBeNull();
      expect(active()!.getBoundingClientRect().bottom).toBeLessThanOrEqual(box.bottom + 1);
      expect(active()!.getBoundingClientRect().top).toBeGreaterThanOrEqual(box.top - 1);
      expect(cells().length).toBeLessThan(250);
    });

    test("puts recent and custom emoji first and finds them", async () => {
      const onSelect = vi.fn();
      await openWith({ onSelect, custom: [shipIt], recent: ["🎉", ":ship-it:", "unknown"] });
      expect(
        [...document.querySelectorAll("[role=rowheader]")]
          .slice(0, 3)
          .map((row) => row.textContent),
      ).toEqual(["Used recently", "Made for this app", "Smileys"]);
      expect(names().slice(0, 3)).toEqual(["party popper", "Ship it", "Ship it"]);
      await userEvent.keyboard("launch");
      await expect.poll(() => names()[0]).toBe("Ship it");
      await userEvent.click(cell("Ship it")!);
      expect(onSelect.mock.calls[0]![0]).toMatchObject({
        character: ":ship-it:",
        image: shipIt.image,
      });
    });

    test("shows a recent emoji that was picked in a skin tone", async () => {
      await openWith({ recent: ["👋🏽", "🎉"], defaultSkinTone: 3 });
      expect(names().slice(0, 2)).toEqual(["waving hand", "party popper"]);
      expect(cells()[0]!.textContent).toBe("👋🏽");
      await userEvent.keyboard("{Escape}");
    });

    test("names no marked emoji while its row is out of the page", async () => {
      await openWith();
      await userEvent.keyboard("{ArrowDown}");
      expect(active()).not.toBeNull();
      await userEvent.click(button("Flags"));
      await expect.poll(() => search().hasAttribute("aria-activedescendant")).toBe(false);
      search().focus();
      await userEvent.keyboard("{ArrowRight}");
      await expect.poll(active).not.toBeNull();
    });

    test("gives the emoji in the chosen skin tone", async () => {
      const onSelect = vi.fn();
      const onSkinToneChange = vi.fn();
      await openWith({ onSelect, onSkinToneChange, defaultSkinTone: 1 });
      expect(button("Light skin tone").getAttribute("aria-pressed")).toBe("true");
      await userEvent.click(button("Dark skin tone"));
      expect(onSkinToneChange.mock.calls.map(([skinTone]) => skinTone)).toEqual([5]);
      await userEvent.click(button("Dark skin tone"));
      expect(button("Dark skin tone").getAttribute("aria-pressed")).toBe("true");
      await userEvent.click(search());
      await userEvent.keyboard("waving hand");
      await expect.poll(() => cell("waving hand")?.textContent).toBe("👋🏿");
      await userEvent.click(cell("waving hand")!);
      expect(onSelect.mock.calls.map(([{ character }]) => character)).toEqual(["👋🏿"]);
    });

    test("jumps to a group", async () => {
      await openWith();
      await userEvent.click(button("Flags"));
      await expect.poll(() => cell("chequered flag")).not.toBeNull();
      await expect.poll(() => button("Flags").getAttribute("aria-current")).toBe("true");
    });

    test("passes axe and fits a phone", async () => {
      await page.viewport(320, 640);
      try {
        await openWith();
        await expectNoAxeViolations();
        const panel = document.querySelector<HTMLElement>(".culmen-emoji-picker__panel")!;
        expect(panel.scrollWidth).toBeLessThanOrEqual(panel.clientWidth);
        expect(panel.getBoundingClientRect().right).toBeLessThanOrEqual(320);
      } finally {
        await page.viewport(414, 896);
      }
    });
  });
}
