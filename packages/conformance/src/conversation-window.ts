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
) => { append: (text: string) => Promise<void>; dispose: () => void };

const turns = Array.from(
  { length: 2000 },
  (_, index) =>
    `Turn ${index + 1}${index % 3 === 0 ? ", which runs long enough to wrap onto a second line" : ""}`,
);

const frame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

const settle = async () => {
  for (let index = 0; index < 4; index += 1) await frame();
};

export const renderConversationWindowMarkup: Render = ({ turns: given, ...props }, container) => {
  const dispose = renderMarkup(spec)(props, container);
  const content = container.querySelector(".culmen-conversation__content")!;
  const add = (text: string) => {
    const item = document.createElement("div");
    item.className = "culmen-conversation-window__item";
    item.textContent = text;
    content.append(item);
  };
  given.forEach(add);
  return { dispose, append: async (text) => add(text) };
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
    return { root, viewport, items, atEnd, append: handle.append };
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
  });
}
