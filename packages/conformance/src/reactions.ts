import type { Reaction, ReactionChange, ReactionChoice } from "@culmen/core";
import spec from "@culmen/core/specs/reactions";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";
import { describeStatic, type StaticContract } from "./static.ts";

export interface ReactionsContract extends StaticContract<typeof spec> {
  choices?: readonly ReactionChoice[];
  onReact?: ((change: ReactionChange) => void) | undefined;
}

export type Render = (props: ReactionsContract, container: HTMLElement) => () => void;

export type RenderLive = (
  props: ReactionsContract & { reactions: readonly Reaction[] },
  container: HTMLElement,
) => { update: (reactions: readonly Reaction[]) => void; dispose: () => void };

export const reactionsFixture: readonly Reaction[] = [
  { emoji: "👍", by: ["Ada Reyes", "Ben Ito"], mine: true },
  { emoji: "👀", by: ["Docs assistant"] },
];

const reactionsIn = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>(".culmen-reactions__reaction"),
];

const add = (root: HTMLElement) => root.querySelector<HTMLButtonElement>(".culmen-reactions__add")!;

export function describeReactions(render: Render, renderLive?: RenderLive) {
  const mount = describeStatic<typeof spec, ReactionsContract>(spec, render, {
    onReact: () => {},
  });
  const disposers: (() => void)[] = [];
  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
  });

  const live = (props: ReactionsContract, reactions = reactionsFixture) => {
    const host = document.createElement("main");
    document.body.append(host);
    const { update, dispose } = renderLive!({ ...props, reactions }, host);
    disposers.push(dispose);
    return { root: host.querySelector<HTMLElement>(".culmen-reactions")!, update };
  };

  describe("Reactions", () => {
    test("names each reaction by its meaning, count and people", () => {
      expect(reactionsIn(mount()).map((button) => button.getAttribute("aria-label"))).toEqual([
        "OK, 3: You, Ada Reyes, and Ben Ito",
        "Seen, 1: Docs assistant",
      ]);
    });

    test("marks your own reaction as pressed and shows no count of one", () => {
      const [mine, other] = reactionsIn(mount());
      expect([mine, other].map((button) => button!.getAttribute("aria-pressed"))).toEqual([
        "true",
        "false",
      ]);
      expect([mine, other].map((button) => button!.textContent)).toEqual(["👍3", "👀"]);
    });

    test("keeps every button at least 24 by 24 CSS pixels", () => {
      for (const button of mount().querySelectorAll("button")) {
        const { width, height } = button.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });

    test.runIf(server.browser === "chromium")(
      "shows the add button while the pointer is over the message or focus is inside",
      async () => {
        const root = mount();
        const opacity = () => getComputedStyle(add(root)).opacity;
        await commands.movePointerAway();
        await expect.poll(opacity).toBe("0");
        await userEvent.hover(root.parentElement!);
        await expect.poll(opacity).toBe("1");
        await commands.movePointerAway();
        await expect.poll(opacity).toBe("0");
        add(root).focus();
        await expect.poll(opacity).toBe("1");
      },
    );
  });

  describe.runIf(renderLive)("Reactions behavior", () => {
    test("adds and removes your reaction", async () => {
      const onReact = vi.fn();
      const { root } = live({ onReact });
      for (const button of reactionsIn(root)) await userEvent.click(button);
      expect(onReact.mock.calls.map(([change]) => change)).toEqual([
        { emoji: "👍", reacted: false },
        { emoji: "👀", reacted: true },
      ]);
    });

    test("opens the choices by keyboard, picks one and returns focus", async () => {
      const onReact = vi.fn();
      const { root } = live({ onReact });
      add(root).focus();
      await userEvent.keyboard("{Enter}");
      expect(add(root).getAttribute("aria-expanded")).toBe("true");
      expect(document.activeElement!.getAttribute("aria-label")).toBe("OK");
      await userEvent.keyboard("{Tab}{Tab}{Enter}");
      expect(onReact.mock.lastCall![0]).toEqual({ emoji: "❤️", reacted: true });
      expect(add(root).getAttribute("aria-expanded")).toBe("false");
      expect(document.activeElement).toBe(add(root));
    });

    test("does nothing more while Enter is held", async () => {
      const onReact = vi.fn();
      const { root } = live({ onReact });
      add(root).focus();
      await userEvent.keyboard("{Enter>5/}");
      expect(root.querySelector(".culmen-reactions__choices")).not.toBeNull();
      expect(onReact).not.toHaveBeenCalled();
      reactionsIn(root)[1]!.focus();
      await userEvent.keyboard("{Enter>5/}");
      expect(onReact).toHaveBeenCalledOnce();
    });

    test("shows who reacted in a tooltip", async () => {
      const { root } = live({ onReact: () => {} });
      await userEvent.hover(reactionsIn(root)[1]!);
      await expect
        .poll(() => document.querySelector('[role="tooltip"]:not([hidden])')?.textContent)
        .toBe("Seen: Docs assistant");
    });

    test("joins a heart sent without its variation selector", async () => {
      const onReact = vi.fn();
      const { root } = live({ onReact }, [{ emoji: "\u2764", by: ["Ada Reyes"], mine: true }]);
      await userEvent.click(add(root));
      const thanks = root.querySelector<HTMLElement>('[aria-label="Thanks"]')!;
      expect(thanks.getAttribute("aria-pressed")).toBe("true");
      await userEvent.click(thanks);
      expect(onReact.mock.lastCall![0]).toEqual({ emoji: "\u2764", reacted: false });
    });

    test("closes the choices with Escape, or when focus leaves", async () => {
      const { root } = live({ onReact: () => {} });
      const after = document.body.appendChild(document.createElement("button"));
      await userEvent.click(add(root));
      await userEvent.keyboard("{Escape}");
      expect(root.querySelector(".culmen-reactions__choices")).toBeNull();
      expect(document.activeElement).toBe(add(root));
      await userEvent.click(add(root));
      after.focus();
      await expect.poll(() => root.querySelector(".culmen-reactions__choices")).toBeNull();
    });

    test("closes the choices when a press lands outside", async () => {
      const { root } = live({ onReact: () => {} });
      const text = document.body.appendChild(document.createElement("p"));
      text.textContent = "Plain text";
      await userEvent.click(add(root));
      await userEvent.click(text);
      await expect.poll(() => root.querySelector(".culmen-reactions__choices")).toBeNull();
    });

    test("offers the app's own choices and names their reactions", async () => {
      const { root } = live({ onReact: () => {}, choices: [{ emoji: "🚀", label: "Ship it" }] }, [
        { emoji: "🚀", by: [], mine: true },
      ]);
      expect(reactionsIn(root)[0]!.getAttribute("aria-label")).toBe("Ship it, 1: You");
      await userEvent.click(add(root));
      const choices = [...root.querySelectorAll(".culmen-reactions__choice")];
      expect(choices.map((choice) => choice.getAttribute("aria-label"))).toEqual(["Ship it"]);
    });

    test("only shows the reactions without onReact", () => {
      const { root } = live({ onReact: undefined });
      expect(root.querySelector("button")).toBeNull();
      expect(reactionsIn(root).map((reaction) => reaction.getAttribute("role"))).toEqual([
        "img",
        "img",
      ]);
    });

    test("keeps focus while others react, and moves it on when your reaction goes", async () => {
      const { root, update } = live({ onReact: () => {} });
      const [mine] = reactionsIn(root);
      await userEvent.click(mine!);
      update([{ ...reactionsFixture[0]!, by: ["Ada Reyes", "Ben Ito", "Cal Okoye"] }]);
      expect(document.activeElement).toBe(mine);
      const shown = [...mine!.querySelectorAll('[aria-hidden="true"]:not([role])')];
      expect(shown.map((part) => part.textContent)).toEqual(["👍", "4"]);
      update([]);
      expect(reactionsIn(root)).toEqual([]);
      expect(document.activeElement).toBe(add(root));
    });

    test("moves focus on when an agent replaces the focused reaction", () => {
      const { root, update } = live({ onReact: () => {} });
      reactionsIn(root)[1]!.focus();
      update([reactionsFixture[0]!, { emoji: "⏳", by: ["Docs assistant"] }]);
      expect(document.activeElement).toBe(add(root));
    });

    test("takes no focus when a reaction goes after focus has left it", async () => {
      const { root, update } = live({ onReact: () => {} });
      const seen = reactionsIn(root)[1]!;
      await userEvent.click(seen);
      seen.blur();
      update([reactionsFixture[0]!]);
      expect(document.activeElement).toBe(document.body);
    });
  });
}
