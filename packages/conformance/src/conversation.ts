import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/conversation";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

export interface ConversationContract {
  "aria-label": string;
  jumpLabel: string;
  class?: string;
  children: readonly string[];
}

export type Render = (props: ConversationContract, container: HTMLElement) => () => void;

export type RenderLive = (
  props: ConversationContract,
  container: HTMLElement,
) => { append: (text: string) => Promise<void>; dispose: () => void };

export const renderConversationMarkup: Render = ({ children, ...props }, container) => {
  const dispose = renderMarkup(spec)(props, container);
  container.querySelector(".culmen-conversation__content")!.append(
    ...children.map((text) => {
      const paragraph = document.createElement("p");
      paragraph.textContent = text;
      return paragraph;
    }),
  );
  return dispose;
};

const turns = Array.from({ length: 12 }, (_, index) => `Turn ${index + 1}`);

const host = () => {
  const element = document.createElement("main");
  element.style.cssText = "block-size: 12rem; inline-size: 20rem";
  document.body.append(element);
  return element;
};

const props = (overrides: Partial<ConversationContract> = {}): ConversationContract => ({
  "aria-label": "Conversation",
  jumpLabel: "Jump to latest",
  children: turns,
  ...overrides,
});

const frame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

export function describeConversation(render: Render, renderLive?: RenderLive) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (overrides: Partial<ConversationContract> = {}) => {
    const element = host();
    disposers.push(render(props(overrides), element));
    return element.querySelector<HTMLElement>(".culmen-conversation")!;
  };

  const live = async (renderer: RenderLive) => {
    const element = host();
    const handle = renderer(props(), element);
    disposers.push(handle.dispose);
    await frame();
    const root = element.querySelector<HTMLElement>(".culmen-conversation")!;
    const viewport = root.querySelector<HTMLElement>('[role="log"]')!;
    const jump = root.querySelector<HTMLButtonElement>(".culmen-conversation__jump")!;
    const atEnd = () => viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight <= 2;
    return { root, viewport, jump, atEnd, append: handle.append };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Conversation in %s mode", (mode) => {
    test("passes axe", async () => {
      document.body.dataset.mode = mode;
      mount();
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("Conversation spec conformance", () => {
    test("renders the markup in the spec", () => {
      const rendered = mount();
      const expected = document.createElement("div");
      disposers.push(renderConversationMarkup(props(), expected));
      expect(structure(rendered)).toEqual(structure(expected.firstElementChild!));
    });

    test("names the log and makes it reachable by keyboard", () => {
      const viewport = mount().querySelector('[role="log"]')!;
      expect(viewport.getAttribute("aria-label")).toBe("Conversation");
      expect(viewport.getAttribute("tabindex")).toBe("0");
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-chat" });
      expect(root.classList.contains("culmen-conversation")).toBe(true);
      expect(root.classList.contains("app-chat")).toBe(true);
    });
  });

  describe.runIf(renderLive !== undefined)("Conversation scroll following", () => {
    test("starts at the newest message with the jump button hidden", async () => {
      const { atEnd, jump, root } = await live(renderLive!);
      expect(atEnd()).toBe(true);
      expect(jump.hidden).toBe(true);
      expect(root.hasAttribute("data-scrolled-away")).toBe(false);
    });

    test("follows new output while the reader is at the end, without moving focus", async () => {
      const { atEnd, append } = await live(renderLive!);
      const outside = document.createElement("button");
      outside.textContent = "Elsewhere";
      document.body.append(outside);
      outside.focus();
      await append("A new reply");
      await frame();
      expect(atEnd()).toBe(true);
      expect(document.activeElement).toBe(outside);
    });

    test("stops following once the reader scrolls away and offers a jump back that keeps focus in the log", async () => {
      const { atEnd, viewport, jump, root, append } = await live(renderLive!);
      viewport.scrollTop = 0;
      await frame();
      await append("A reply while reading");
      await frame();
      expect(viewport.scrollTop).toBe(0);
      expect(jump.hidden).toBe(false);
      expect(root.hasAttribute("data-scrolled-away")).toBe(true);
      await userEvent.click(jump);
      await frame();
      expect(atEnd()).toBe(true);
      expect(jump.hidden).toBe(true);
      expect(document.activeElement).toBe(viewport);
    });
  });
}
