import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/conversation";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { drawnIcon, renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

export interface ConversationContract extends SpecProps<typeof spec> {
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

export const renderConversationMarkup: Render = ({ children, jumpLabel, ...props }, container) => {
  const dispose = renderMarkup(spec)(props, container);
  container.querySelector(".culmen-conversation__jump")!.setAttribute("aria-label", jumpLabel);
  container.querySelector(".culmen-conversation__content")!.append(
    ...children.map((text) => {
      const paragraph = document.createElement("p");
      paragraph.textContent = text;
      return paragraph;
    }),
  );
  return dispose;
};

const turns = Array.from({ length: 40 }, (_, index) => `Turn ${index + 1}`);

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

  const live = async (renderer: RenderLive, overrides: Partial<ConversationContract> = {}) => {
    const element = host();
    const handle = renderer(props(overrides), element);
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

  const cases = [{}, ...propCases(spec)];

  describe.each(["light", "dark"])("Conversation in %s mode", (mode) => {
    test.each(cases.map((given) => [JSON.stringify(given), given] as const))(
      "%s passes axe",
      async (_, given) => {
        document.body.dataset.mode = mode;
        mount(given);
        const { violations } = await axe.run(document.body);
        expect(violations.map((violation) => violation.id)).toEqual([]);
      },
    );
  });

  describe("Conversation spec conformance", () => {
    test.each(cases.map((given) => [JSON.stringify(given), given] as const))(
      "renders the markup in the spec with %s",
      (_, given) => {
        const rendered = mount(given);
        const expected = document.createElement("div");
        disposers.push(renderConversationMarkup(props(given), expected));
        expect(structure(rendered)).toEqual(structure(expected.firstElementChild!));
      },
    );

    test("skips rendering turns out of view when virtual and keeps them in the page", async () => {
      const root = mount({ virtual: true });
      const viewport = root.querySelector<HTMLElement>('[role="log"]')!;
      viewport.scrollTop = viewport.scrollHeight;
      await frame();
      const middle = root.querySelectorAll<HTMLElement>(".culmen-conversation__content > *")[20]!;
      const style = getComputedStyle(middle);
      expect(style.contentVisibility).toBe("auto");
      expect(middle.getBoundingClientRect().height).toBe(
        parseFloat(style.containIntrinsicBlockSize.replace("auto", "")),
      );
      expect(viewport.textContent).toContain("Turn 21");
    });

    test("names the log and makes it reachable by keyboard", () => {
      const viewport = mount().querySelector('[role="log"]')!;
      expect(viewport.getAttribute("aria-label")).toBe("Conversation");
      expect(viewport.getAttribute("tabindex")).toBe("0");
    });

    test("keeps the messages in a centered reading column when the space is wide", () => {
      const root = mount();
      const column = (width: string, max = "") => {
        root.parentElement!.style.inlineSize = width;
        root.style.setProperty("--culmen-conversation-max", max);
        const log = root.querySelector('[role="log"] > *')!.getBoundingClientRect();
        const turn = root.querySelector("p")!.getBoundingClientRect();
        return { start: turn.left - log.left, end: log.right - turn.right, size: turn.width };
      };
      expect(column("20rem")).toEqual({ start: 16, end: 16, size: 288 });
      const wide = column("80rem");
      expect(wide.size).toBe(46 * 16);
      expect(wide.start).toBe(wide.end);
      expect(column("80rem", "100%").start).toBe(16);
      root.parentElement!.style.setProperty("--culmen-conversation-max", "30rem");
      expect(column("80rem").size).toBe(28 * 16);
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

  describe.runIf(renderLive !== undefined).each([{}, { virtual: true }])(
    "Conversation scroll following with %o",
    (given) => {
      test("starts at the newest message with the jump button hidden", async () => {
        const { atEnd, jump, root } = await live(renderLive!, given);
        expect(atEnd()).toBe(true);
        expect(jump.hidden).toBe(true);
        expect(root.hasAttribute("data-scrolled-away")).toBe(false);
      });

      test("follows new output while the reader is at the end, without moving focus", async () => {
        const { atEnd, append } = await live(renderLive!, given);
        const outside = document.createElement("button");
        outside.textContent = "Elsewhere";
        document.body.append(outside);
        outside.focus();
        await append("A new reply");
        await frame();
        expect(atEnd()).toBe(true);
        expect(document.activeElement).toBe(outside);
      });

      test("keeps following when the turns reflow, such as when a web font loads", async () => {
        const { atEnd, jump, viewport } = await live(renderLive!, given);
        for (const size of ["0.75rem", "1.5rem", "1rem"]) {
          viewport.style.fontSize = size;
          await frame();
          expect(atEnd()).toBe(true);
          expect(jump.hidden).toBe(true);
        }
      });

      test("stops following once the reader scrolls away and offers a jump back that keeps focus in the log", async () => {
        const { atEnd, viewport, jump, root, append } = await live(renderLive!, given);
        viewport.scrollTop = 0;
        await frame();
        await append("A reply while reading");
        await frame();
        expect(viewport.scrollTop).toBe(0);
        expect(jump.hidden).toBe(false);
        expect(root.hasAttribute("data-scrolled-away")).toBe(true);
        expect(jump.getAttribute("aria-label")).toBe("Jump to latest");
        expect(jump.textContent).toBe("");
        expect(drawnIcon(jump)).toBe("arrow-down");
        await userEvent.click(jump);
        await frame();
        expect(atEnd()).toBe(true);
        expect(jump.hidden).toBe(true);
        expect(document.activeElement).toBe(viewport);
      });
    },
  );
}
