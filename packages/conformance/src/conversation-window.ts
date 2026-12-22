import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/conversation-window";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";

export interface ConversationWindowContract {
  "aria-label": string;
  jumpLabel: string;
  class?: string;
  turns: readonly string[];
}

export type Render = (
  props: ConversationWindowContract,
  container: HTMLElement,
) => {
  append: (text: string) => Promise<void>;
  prepend: (texts: readonly string[]) => Promise<void>;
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
  item.className = "culmen-conversation-window__item";
  item.textContent = text;
  return item;
};

export const renderConversationWindowMarkup: Render = ({ turns: given, ...props }, container) => {
  const dispose = renderMarkup(spec)(props, container);
  const content = container.querySelector(".culmen-conversation__content")!;
  content.append(...given.map(createTurn));
  return {
    dispose,
    append: async (text) => content.append(createTurn(text)),
    prepend: async (texts) => content.prepend(...texts.map(createTurn)),
  };
};

export function describeConversationWindow(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = async (overrides: Partial<ConversationWindowContract> = {}) => {
    const element = document.createElement("main");
    element.style.cssText = "block-size: 12rem; inline-size: 20rem";
    document.body.append(element);
    const handle = render(
      { "aria-label": "Conversation", jumpLabel: "Jump to latest", turns, ...overrides },
      element,
    );
    disposers.push(handle.dispose);
    await settle();
    const root = element.querySelector<HTMLElement>(".culmen-conversation-window")!;
    const viewport = root.querySelector<HTMLElement>('[role="log"]')!;
    const items = () =>
      [...root.querySelectorAll<HTMLElement>(".culmen-conversation-window__item")].map(
        (item) => item.textContent,
      );
    const atEnd = () => viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight <= 2;
    const place = () => {
      const { top } = viewport.getBoundingClientRect();
      const first = [
        ...root.querySelectorAll<HTMLElement>(".culmen-conversation-window__item"),
      ].find((item) => item.getBoundingClientRect().bottom > top)!;
      return `${first.textContent} at ${Math.round(first.getBoundingClientRect().top - top)}`;
    };
    return { root, viewport, items, atEnd, place, append: handle.append, prepend: handle.prepend };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("ConversationWindow in %s mode", (mode) => {
    test("passes axe", async () => {
      document.body.dataset.mode = mode;
      await mount();
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("ConversationWindow spec conformance", () => {
    test("renders the markup in the spec around its turns", async () => {
      const { root } = await mount({ turns: [] });
      const expected = document.createElement("div");
      disposers.push(
        renderConversationWindowMarkup(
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

  describe.runIf(scripted)("ConversationWindow windowing", () => {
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
        [...viewport.querySelectorAll<HTMLElement>(".culmen-conversation-window__item")]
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
          [...viewport.querySelectorAll<HTMLElement>(".culmen-conversation-window__item")].map(
            (item) => [item.textContent, item.getBoundingClientRect().top],
          ),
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
}
