import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/message-feed";
import type { LoadStatus } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

export interface MessageFeedContract {
  "aria-label": string;
  jumpLabel: string;
  class?: string;
  turns: readonly string[];
  time?: (turn: Turn) => Date;
  describe?: (turn: Turn) => string | undefined;
  unreadFrom?: string;
  jumpTo?: string;
  onJump?: (key: string) => void;
  onStartReached?: () => void;
  status?: LoadStatus;
  announce?: boolean;
}

export interface Turn {
  id: string;
  text: string;
}

export type Render = (
  props: MessageFeedContract,
  container: HTMLElement,
) => {
  append: (text: string) => Promise<void>;
  prepend: (texts: readonly string[]) => Promise<void>;
  jumpTo: (key: string | undefined) => Promise<void>;
  rewriteLast: (text: string) => Promise<void>;
  setStatus: (status: LoadStatus) => Promise<void>;
  stopAsking: () => Promise<void>;
  dispose: () => void;
};

const turns = Array.from(
  { length: 2000 },
  (_, index) =>
    `Turn ${index + 1}${index % 3 === 0 ? ", which runs long enough to wrap onto a second line" : ""}`,
);

const frame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

const settle = async () => {
  for (let index = 0; index < 4; index += 1) await frame();
};

const createTurn = (text: string) => {
  const item = document.createElement("div");
  item.className = "culmen-message-feed__item";
  item.textContent = text;
  return item;
};

export const renderMessageFeedMarkup: Render = (
  { turns: given, jumpLabel, ...props },
  container,
) => {
  const dispose = renderMarkup(spec)(props, container);
  container.querySelector(".culmen-conversation__jump")!.setAttribute("aria-label", jumpLabel);
  const content = container.querySelector(".culmen-conversation__content")!;
  content.append(...given.map(createTurn));
  return {
    dispose,
    append: async (text) => content.append(createTurn(text)),
    prepend: async (texts) => content.prepend(...texts.map(createTurn)),
    jumpTo: async () => {},
    rewriteLast: async () => {},
    setStatus: async () => {},
    stopAsking: async () => {},
  };
};

const say = ({ text }: Turn) => `Ada: ${text}`;

const focused = () => document.activeElement!.getAttribute("aria-label");

export function describeMessageFeed(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = async (overrides: Partial<MessageFeedContract> = {}) => {
    const element = document.createElement("main");
    element.style.cssText = "block-size: 12rem; inline-size: 20rem";
    document.body.append(element);
    const handle = render(
      { "aria-label": "Conversation", jumpLabel: "Jump to latest", turns, ...overrides },
      element,
    );
    disposers.push(handle.dispose);
    await settle();
    const root = element.querySelector<HTMLElement>(".culmen-message-feed")!;
    const viewport = root.querySelector<HTMLElement>('[role="log"]')!;
    const items = () =>
      [...root.querySelectorAll<HTMLElement>(".culmen-message-feed__item")].map(
        (item) => item.textContent,
      );
    const atEnd = () => viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight <= 2;
    const place = () => {
      const { top } = viewport.getBoundingClientRect();
      const first = [...root.querySelectorAll<HTMLElement>(".culmen-message-feed__item")].find(
        (item) => item.getBoundingClientRect().bottom > top,
      )!;
      return `${first.textContent} at ${Math.round(first.getBoundingClientRect().top - top)}`;
    };
    return { ...handle, root, viewport, items, atEnd, place };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("MessageFeed in %s mode", (mode) => {
    test("passes axe", async () => {
      document.body.dataset.mode = mode;
      await mount();
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("MessageFeed spec conformance", () => {
    test("renders the markup in the spec around its turns", async () => {
      const { root } = await mount({ turns: [] });
      const expected = document.createElement("div");
      disposers.push(
        renderMessageFeedMarkup(
          { "aria-label": "Conversation", jumpLabel: "Jump to latest", turns: [] },
          expected,
        ).dispose,
      );
      expect(structure(root)).toEqual(structure(expected.firstElementChild!));
    });

    test("defines every documented CSS variable", async () => {
      const style = getComputedStyle((await mount()).root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the root", async () => {
      const { root } = await mount({ class: "app-chat" });
      expect(root.classList.contains("app-chat")).toBe(true);
    });
  });

  describe.runIf(scripted)("MessageFeed windowing", () => {
    test("starts at the newest turn and keeps only turns near the view in the page", async () => {
      const { items, atEnd } = await mount();
      expect(atEnd()).toBe(true);
      expect(items().length).toBeLessThan(40);
      expect(items().at(-1)).toBe(turns.at(-1));
    });

    test("renders the first turns once the reader scrolls to the top", async () => {
      const { items, viewport, root } = await mount();
      viewport.scrollTop = 0;
      await settle();
      viewport.scrollTop = 0;
      await settle();
      expect(items()[0]).toBe(turns[0]);
      expect(root.hasAttribute("data-scrolled-away")).toBe(true);
    });

    test("follows a new turn while the reader is at the end", async () => {
      const { items, atEnd, append } = await mount();
      await append("A new reply");
      await settle();
      expect(atEnd()).toBe(true);
      expect(items().at(-1)).toBe("A new reply");
    });

    test.each([
      ["at the top", 0],
      ["in the middle", 40_000],
    ])("keeps the reader's place %s when older turns load above", async (_name, top) => {
      const { viewport, place, prepend } = await mount();
      viewport.scrollTop = top;
      await settle();
      viewport.scrollTop = top;
      await settle();
      const before = place();
      for (const batch of ["Older", "Oldest"]) {
        await prepend(
          Array.from({ length: 20 }, (_turn, index) =>
            `${batch} turn ${index} that wraps `.repeat(1 + (index % 4)),
          ),
        );
        for (let index = 0; index < 6; index += 1) {
          await frame();
          expect(place()).toBe(before);
        }
      }
    });

    test("keeps the newest turn in view when older turns load above", async () => {
      const { items, atEnd, prepend } = await mount();
      await prepend(["Older turn"]);
      await settle();
      expect(atEnd()).toBe(true);
      expect(items().at(-1)).toBe(turns.at(-1));
    });

    test("moves only as far as the reader scrolls past turns not measured yet", async () => {
      const { viewport, place } = await mount();
      viewport.scrollTop = 40_000;
      await settle();
      const offset = (text: string) =>
        [...viewport.querySelectorAll<HTMLElement>(".culmen-message-feed__item")]
          .find((item) => item.textContent === text)
          ?.getBoundingClientRect().top;
      for (let step = 0; step < 10; step += 1) {
        const text = place().split(" at ")[0]!;
        const from = offset(text)!;
        viewport.scrollBy(0, -60);
        await settle();
        expect(offset(text)! - from).toBeCloseTo(60, 0);
      }
    });

    test("finishes a smooth scroll past turns not measured yet, without a jump", async () => {
      const { viewport } = await mount();
      viewport.scrollTop = 40_000;
      await settle();
      const offsets = () =>
        new Map(
          [...viewport.querySelectorAll<HTMLElement>(".culmen-message-feed__item")].map((item) => [
            item.textContent,
            item.getBoundingClientRect().top,
          ]),
        );
      const scroll = { ended: false };
      viewport.addEventListener("scrollend", () => (scroll.ended = true), { once: true });
      let travelled = 0;
      let last = offsets();
      viewport.scrollBy({ top: -2000, behavior: "smooth" });
      for (let index = 0; index < 300 && !scroll.ended; index += 1) {
        await frame();
        const next = offsets();
        const shared = [...next.keys()].find((text) => last.has(text))!;
        const step = next.get(shared)! - last.get(shared)!;
        expect(step).toBeGreaterThanOrEqual(-1);
        travelled += step;
        last = next;
      }
      expect(travelled).toBeCloseTo(2000, -1);
    });

    test("keeps the reader's place when the window gets narrower", async () => {
      const { root, viewport, place } = await mount();
      viewport.scrollTop = 40_000;
      await settle();
      const before = place();
      root.parentElement!.style.inlineSize = "10rem";
      for (let index = 0; index < 6; index += 1) {
        await frame();
        expect(place()).toBe(before);
      }
    });
  });

  describe.runIf(scripted)("MessageFeed with 10,000 messages of different heights", () => {
    const many = Array.from(
      { length: 10_000 },
      (_turn, index) => `Message ${index} ${"that says a little more ".repeat((index * 7) % 13)}`,
    );

    test("keeps the reader's place while older messages load and new ones arrive", async () => {
      const { viewport, place, prepend, append, items } = await mount({ turns: many });
      viewport.scrollTop = viewport.scrollHeight / 2;
      await settle();
      const before = place();
      for (let round = 0; round < 5; round += 1) {
        await prepend(many.slice(0, 50).map((text) => `Older ${round} ${text}`));
        await append(`Arrived ${round} ${"and wraps ".repeat(round * 6)}`);
        await frame();
        expect(place()).toBe(before);
      }
      expect(items().length).toBeLessThan(40);
    });

    test("counts what arrived below while the reader is away", async () => {
      const { root, viewport, append } = await mount({ turns: many });
      viewport.scrollTop = 40_000;
      await settle();
      const jump = root.querySelector<HTMLElement>(".culmen-conversation__jump")!;
      expect(jump.getAttribute("aria-label")).toBe("Jump to latest");
      expect(jump.hasAttribute("data-count")).toBe(false);
      await append("One");
      await append("Two");
      expect(jump.getAttribute("aria-label")).toBe("2 new messages");
      expect(jump.dataset["count"]).toBe("2");
      jump.click();
      await settle();
      expect(jump.hidden).toBe(true);
    });

    test("jumps to a message far away, and stays there while heights settle", async () => {
      const { viewport, jumpTo } = await mount({ turns: many });
      for (const key of ["1200", "7431", "3"]) {
        await jumpTo(key);
        await settle();
        await settle();
        const item = viewport.querySelector<HTMLElement>("[data-target]")!;
        expect(item.dataset["key"]).toBe(key);
        const { top } = item.getBoundingClientRect();
        const edge = viewport.getBoundingClientRect();
        const wanted = key === "3" ? expect.any(Number) : Math.round(edge.height / 4);
        expect(Math.round(top - edge.top)).toEqual(wanted);
        expect(top).toBeGreaterThanOrEqual(edge.top);
        expect(top).toBeLessThan(edge.bottom);
      }
    });
  });

  describe.runIf(scripted)("MessageFeed for people", () => {
    const short = turns.slice(0, 60);

    test("marks where a day and the unread messages start", async () => {
      const { root } = await mount({
        turns: ["Late", "Early", "Later"],
        time: ({ id }) => new Date(2020, 0, id === "0" ? 1 : 2),
        unreadFrom: "2",
      });
      expect(
        [...root.querySelectorAll(".culmen-message-feed__divider")].map((line) => line.textContent),
      ).toEqual(["Wednesday, January 1, 2020", "Thursday, January 2, 2020", "New"]);
    });

    test("asks for older messages once each time the reader nears the start", async () => {
      let asked = 0;
      const { viewport, prepend } = await mount({ onStartReached: () => (asked += 1) });
      expect(asked).toBe(0);
      viewport.scrollTop = 0;
      await settle();
      viewport.scrollTop = 20;
      await settle();
      expect(asked).toBe(1);
      await prepend(turns.slice(0, 50));
      await settle();
      expect(asked).toBe(1);
      viewport.scrollTop = 0;
      await settle();
      expect(asked).toBe(2);
    });

    test("moves between messages with the arrow keys from one tab stop", async () => {
      const { viewport } = await mount({ turns: short, describe: say });
      expect(viewport.querySelectorAll('[tabindex="0"]').length).toBe(1);
      await userEvent.tab();
      expect(focused()).toBe(say({ id: "", text: short.at(-1)! }));
      await userEvent.keyboard("{ArrowUp}{ArrowUp}");
      expect(focused()).toBe(say({ id: "", text: short.at(-3)! }));
      await userEvent.keyboard("{Home}");
      expect(focused()).toBe(say({ id: "", text: short[0]! }));
      const { top } = document.activeElement!.getBoundingClientRect();
      expect(top).toBeGreaterThanOrEqual(viewport.getBoundingClientRect().top - 1);
    });

    test("moves the focus with a jump that starts inside the feed", async () => {
      const { jumpTo } = await mount({ describe: say });
      await userEvent.tab();
      await jumpTo("12");
      await settle();
      expect(focused()).toBe(say({ id: "12", text: turns[12]! }));
    });

    test("keeps the message that has the focus in the page", async () => {
      const { viewport, root } = await mount({ describe: say });
      await userEvent.tab();
      const element = document.activeElement!;
      viewport.scrollTop = 4000;
      await settle();
      expect(document.activeElement).toBe(element);
      expect(element.getBoundingClientRect().top).toBeGreaterThan(
        root.getBoundingClientRect().bottom,
      );
    });

    test("moves from one control to the next in a message that is out of view", async () => {
      const { viewport, root } = await mount();
      viewport.scrollTop = 0;
      await settle();
      const message = root.querySelector(".culmen-message-feed__item")!;
      const [first, second] = ["Copy", "Retry"].map((text) => {
        const button = document.createElement("button");
        button.textContent = text;
        message.append(button);
        return button;
      });
      first!.focus();
      viewport.scrollTop = 4000;
      await settle();
      await userEvent.tab();
      expect(document.activeElement).toBe(second);
      second!.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
      await settle();
      expect(document.activeElement).toBe(second);
      second!.blur();
      viewport.scrollTop = 8000;
      await settle();
      expect(message.isConnected).toBe(false);
    });

    test("announces new messages only, and not older ones or those scrolled to", async () => {
      const { root, viewport, append, prepend } = await mount({ describe: say });
      const spoken = () => root.querySelector(".culmen-live-region")!.textContent;
      viewport.scrollTop = 0;
      await settle();
      await prepend(["Old news"]);
      expect(spoken()).toBe("");
      await append("Deployed");
      expect(spoken()).toBe("Ada: Deployed");
      expect(viewport.getAttribute("aria-live")).toBe("off");
    });

    test("announces a response that streams once, when it is whole", async () => {
      const { root, append, rewriteLast } = await mount({
        describe: (turn) => (turn.text.endsWith("…") ? undefined : say(turn)),
      });
      const region = root.querySelector(".culmen-live-region")!;
      const heard: (string | null)[] = [];
      const observer = new MutationObserver(() => heard.push(region.textContent));
      observer.observe(region, { childList: true, characterData: true, subtree: true });
      await append("It…");
      for (const text of ["It works…", "It works now…", "It works now.", "It works now. Really."])
        await rewriteLast(text);
      await settle();
      expect(heard).toEqual(["Ada: It works now."]);
      await append("OK");
      await append("OK");
      await settle();
      observer.disconnect();
      expect(heard.slice(1)).toEqual(["Ada: OK", "Ada: OK"]);
    });

    test("waits for a response that streams before it announces what follows", async () => {
      let streaming = true;
      const { root, append } = await mount({
        describe: (turn) => (streaming && turn.text === "It…" ? undefined : say(turn)),
      });
      const spoken = () => root.querySelector(".culmen-live-region")!.textContent;
      await append("It…");
      await append("Deployed");
      expect(spoken()).toBe("");
      streaming = false;
      await append("Done");
      expect(spoken()).toBe("Ada: It… Ada: Deployed Ada: Done");
    });

    test("announces how many messages arrived when there are more than three", async () => {
      let streaming = true;
      const { root, append } = await mount({
        describe: (turn) => (streaming ? undefined : say(turn)),
      });
      for (const text of ["One", "Two", "Three"]) await append(text);
      streaming = false;
      await append("Four");
      expect(root.querySelector(".culmen-live-region")!.textContent).toBe("4 new messages");
    });

    test("asks again for older messages when loading ends without any", async () => {
      let asked = 0;
      const { viewport, setStatus } = await mount({ onStartReached: () => (asked += 1) });
      const nudge = async (top: number) => {
        viewport.scrollTop = top;
        await settle();
      };
      await nudge(0);
      await setStatus("running");
      await nudge(20);
      expect(asked).toBe(1);
      await setStatus("done");
      await nudge(0);
      expect(asked).toBe(2);
    });

    test("asks again after a failure that the app clears without loading", async () => {
      let asked = 0;
      const { viewport, setStatus } = await mount({ onStartReached: () => (asked += 1) });
      const nudge = async (top: number) => {
        viewport.scrollTop = top;
        await settle();
      };
      await nudge(0);
      await setStatus("failed");
      await nudge(20);
      expect(asked).toBe(1);
      await setStatus("done");
      await nudge(0);
      expect(asked).toBe(2);
    });

    test("says that older messages did not load, and asks again only when told to", async () => {
      let asked = 0;
      const { root, viewport, setStatus } = await mount({ onStartReached: () => (asked += 1) });
      const line = () => root.querySelector(".culmen-message-feed__problem");
      const nudge = async (top: number) => {
        viewport.scrollTop = top;
        await settle();
      };
      await nudge(0);
      await setStatus("running");
      expect(line()).toBe(null);
      await setStatus("failed");
      expect(line()!.querySelector("[role=status]")!.textContent).toBe(
        "Earlier messages did not load.",
      );
      await nudge(20);
      await nudge(0);
      expect(asked).toBe(1);
      line()!.querySelector("button")!.click();
      expect(asked).toBe(2);
    });

    test.each([
      ["to the log", undefined],
      ["to a message", say],
    ])("keeps the focus on Try again while it loads, and then moves it %s", async (_, sayTurn) => {
      const { root, viewport, setStatus, prepend } = await mount({
        turns: short,
        status: "failed",
        onStartReached: () => {},
        ...(sayTurn && { describe: sayTurn }),
      });
      const retry = root.querySelector<HTMLElement>(".culmen-message-feed__retry")!;
      retry.focus();
      await setStatus("running");
      expect(document.activeElement).toBe(retry);
      expect(retry.getAttribute("aria-disabled")).toBe("true");
      expect(root.querySelectorAll(".culmen-spinner").length).toBe(0);
      await prepend(["Older"]);
      await setStatus("done");
      expect(retry.isConnected).toBe(false);
      const active = document.activeElement!;
      expect(viewport.contains(active)).toBe(true);
      expect(active === viewport).toBe(sayTurn === undefined);
    });

    test("moves the focus to the log when the app stops offering to try again", async () => {
      const { root, viewport, stopAsking } = await mount({
        status: "failed",
        onStartReached: () => {},
      });
      root.querySelector<HTMLElement>(".culmen-message-feed__retry")!.focus();
      await stopAsking();
      expect(root.querySelector(".culmen-message-feed__problem")).not.toBe(null);
      expect(document.activeElement).toBe(viewport);
    });

    test("offers no button to try again when the app cannot load more", async () => {
      const { root } = await mount({ status: "failed" });
      expect(root.querySelector(".culmen-message-feed__problem button")).toBe(null);
    });

    test("jumps to the same message again once the app has cleared the jump", async () => {
      const done: string[] = [];
      const { viewport, jumpTo, prepend } = await mount({ onJump: (key) => done.push(key) });
      const inView = () => {
        const item = viewport.querySelector('[data-key="900"]');
        return item !== null && item.getBoundingClientRect().top < 200;
      };
      for (let round = 1; round <= 2; round += 1) {
        await jumpTo("900");
        await settle();
        await settle();
        expect(inView()).toBe(true);
        expect(done.length).toBe(round);
        await jumpTo(undefined);
        viewport.scrollTop = 0;
        await settle();
        expect(inView()).toBe(false);
      }
      await jumpTo("2000 0");
      await settle();
      expect(done.length).toBe(2);
      await prepend(["Found later"]);
      await settle();
      expect(done.at(-1)).toBe("2000 0");
    });

    test("stays quiet when announcements are off", async () => {
      const { root, append } = await mount({ describe: say, announce: false });
      await append("Deployed");
      expect(root.querySelector(".culmen-live-region")!.textContent).toBe("");
    });

    test.each(["running", "failed"] as const)(
      "passes axe with every part and %s",
      async (status) => {
        await mount({
          turns: short,
          describe: say,
          status,
          onStartReached: () => {},
          time: () => new Date(2020, 0, 1),
          unreadFrom: "59",
        });
        const { violations } = await axe.run(document.body);
        expect(violations.map((violation) => violation.id)).toEqual([]);
      },
    );
  });
}
