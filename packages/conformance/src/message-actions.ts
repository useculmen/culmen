import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/message-actions";
import { propCases, type ChangeDetails, type SpecProps } from "@culmen/core";
import { pinIcon, type IconSource } from "@culmen/icons";
import axe from "axe-core";
import { drawnIcon, renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export interface MessageActionsContract extends SpecProps<typeof spec> {
  "aria-label": string;
  copyLabel: string;
  retryLabel: string;
  likeLabel: string;
  dislikeLabel: string;
  class?: string;
  copyText?: string | undefined;
  onRetry?: (() => void) | undefined;
  rating?: "like" | "dislike" | null;
  defaultRating?: "like" | "dislike" | null;
  onRatingChange?:
    | ((rating: "like" | "dislike" | null, details: ChangeDetails) => void)
    | undefined;
  actions?: readonly { icon: IconSource; label: string; onSelect: () => void }[];
}

export type Render = (props: MessageActionsContract, container: HTMLElement) => () => void;

export const renderMessageActionsMarkup: Render = (
  { copyLabel, retryLabel, likeLabel, dislikeLabel, rating, ...props },
  container,
) => {
  const dispose = renderMarkup(spec)(props, container);
  const labels = { copy: copyLabel, retry: retryLabel, like: likeLabel, dislike: dislikeLabel };
  for (const [part, label] of Object.entries(labels))
    container.querySelector(`.culmen-message-actions__${part}`)!.setAttribute("aria-label", label);
  if (rating)
    container
      .querySelector(`.culmen-message-actions__${rating}`)!
      .setAttribute("aria-pressed", "true");
  return dispose;
};

const host = () => {
  const element = document.createElement("main");
  element.style.cssText = "padding: 1rem; background: var(--culmen-color-bg-canvas)";
  document.body.append(element);
  return element;
};

const defaults = (given: Partial<MessageActionsContract>): MessageActionsContract => ({
  "aria-label": "Message actions",
  copyLabel: "Copy",
  retryLabel: "Retry",
  likeLabel: "Helpful",
  dislikeLabel: "Not helpful",
  ...given,
});

export function describeMessageActions(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (overrides: Partial<MessageActionsContract> = {}) => {
    const element = host();
    disposers.push(render(defaults(overrides), element));
    const root = element.querySelector<HTMLElement>(".culmen-message-actions")!;
    const part = (name: string) =>
      root.querySelector<HTMLElement>(`.culmen-message-actions__${name}`)!;
    return {
      root,
      copy: part("copy"),
      retry: part("retry"),
      like: part("like"),
      dislike: part("dislike"),
      status: part("status"),
    };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
    vi.restoreAllMocks();
  });

  const cases = propCases(spec);

  describe.each(["light", "dark"])("MessageActions in %s mode", (mode) => {
    test.each(cases.map((props) => [JSON.stringify(props), props] as const))(
      "%s passes axe",
      async (_, props) => {
        document.body.dataset.mode = mode;
        mount(props);
        const { violations } = await axe.run(document.body);
        expect(violations.map((violation) => violation.id)).toEqual([]);
      },
    );
  });

  describe("MessageActions spec conformance", () => {
    test.each(cases.map((props) => [JSON.stringify(props), props] as const))(
      "renders the markup in the spec with %s",
      (_, props) => {
        const { root } = mount(props);
        const expected = document.createElement("div");
        disposers.push(renderMessageActionsMarkup(defaults(props), expected));
        expect(structure(root)).toEqual(structure(expected.firstElementChild!));
      },
    );

    test("is a named group whose rating buttons are toggles", () => {
      const { root, like, dislike, status } = mount({ rating: "like" });
      expect(root.getAttribute("role")).toBe("group");
      expect(root.getAttribute("aria-label")).toBe("Message actions");
      expect(like.getAttribute("aria-pressed")).toBe("true");
      expect(dislike.getAttribute("aria-pressed")).toBe("false");
      expect(status.getAttribute("role")).toBe("status");
    });

    test("names every action by its label and shows it as an icon", () => {
      const { copy, retry, like, dislike } = mount({
        copyLabel: "Copy answer",
        retryLabel: "Try again",
        likeLabel: "Good answer",
        dislikeLabel: "Bad answer",
      });
      const named = [copy, retry, like, dislike].map((button) => [
        button.getAttribute("aria-label"),
        drawnIcon(button),
        button.textContent,
      ]);
      expect(named).toEqual([
        ["Copy answer", "copy", ""],
        ["Try again", "refresh", ""],
        ["Good answer", "like", ""],
        ["Bad answer", "dislike", ""],
      ]);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount().root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the root", () => {
      const { root } = mount({ class: "app-actions" });
      expect(root.classList.contains("culmen-message-actions")).toBe(true);
      expect(root.classList.contains("app-actions")).toBe(true);
    });

    test("meets the 24 by 24 CSS pixel target size on every action", () => {
      const { copy, retry, like, dislike } = mount();
      for (const button of [copy, retry, like, dislike]) {
        const { width, height } = button.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });
  });

  describe("MessageActions at rest", () => {
    test.runIf(server.browser === "chromium")(
      "appears for the pointer, for focus and once rated, and never moves the page",
      async () => {
        const { root, copy } = mount();
        const opacity = () => getComputedStyle(root).opacity;
        await commands.movePointerAway();
        await expect.poll(opacity).toBe("0");
        expect(root.offsetHeight).toBeGreaterThan(0);
        await userEvent.hover(root.parentElement!);
        await expect.poll(opacity).toBe("1");
        await commands.movePointerAway();
        await expect.poll(opacity).toBe("0");
        copy.focus();
        await expect.poll(opacity).toBe("1");
        expect(getComputedStyle(mount({ rating: "like" }).root).opacity).toBe("1");
        expect(getComputedStyle(mount({ visibility: "always" }).root).opacity).toBe("1");
      },
    );
  });

  describe.runIf(scripted)("MessageActions behavior", () => {
    test("shows only what the app handles, then the app's own actions", async () => {
      const onSelect = vi.fn();
      const { root } = mount({
        copyText: undefined,
        onRetry: undefined,
        onRatingChange: undefined,
        actions: [{ icon: pinIcon, label: "Pin", onSelect }],
      });
      const buttons = [...root.querySelectorAll("button")];
      expect(buttons.map((button) => button.getAttribute("aria-label"))).toEqual(["Pin"]);
      await userEvent.click(buttons[0]!);
      expect(onSelect).toHaveBeenCalledOnce();
    });

    test("copies the message text and announces it", async () => {
      const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
      const { copy, status } = mount({ copyText: "The answer" });
      await userEvent.click(copy);
      await vi.waitFor(() => expect(status.textContent).toBe("Copied"));
      expect(write).toHaveBeenCalledWith("The answer");
      expect(copy.getAttribute("aria-label")).toBe("Copy");
      expect(drawnIcon(copy)).toBe("copied");
    });

    test("asks for another answer", async () => {
      const onRetry = vi.fn();
      await userEvent.click(mount({ onRetry }).retry);
      expect(onRetry).toHaveBeenCalledOnce();
    });

    test("rates the message, and clears the rating when pressed again", async () => {
      const onRatingChange = vi.fn();
      const { like, dislike } = mount({ onRatingChange });
      const pressed = () => [like, dislike].map((button) => button.getAttribute("aria-pressed"));
      await userEvent.click(like);
      expect(pressed()).toEqual(["true", "false"]);
      await userEvent.click(dislike);
      expect(pressed()).toEqual(["false", "true"]);
      await userEvent.click(dislike);
      expect(pressed()).toEqual(["false", "false"]);
      expect(onRatingChange.mock.calls.map(([rating]) => rating)).toEqual([
        "like",
        "dislike",
        null,
      ]);
    });

    test("starts from its default rating, and keeps the one the app holds", async () => {
      const own = mount({ defaultRating: "dislike" });
      expect(own.dislike.getAttribute("aria-pressed")).toBe("true");
      const held = mount({ rating: null });
      await userEvent.click(held.like);
      expect(held.like.getAttribute("aria-pressed")).toBe("false");
    });
  });

  describe("MessageActions in forced colors", () => {
    test.runIf(server.browser === "chromium")("marks a pressed rating with a border", async () => {
      await commands.emulateForcedColors(true);
      try {
        const { like, dislike } = mount({ rating: "like" });
        expect(getComputedStyle(like).borderTopColor).not.toBe(
          getComputedStyle(dislike).borderTopColor,
        );
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
