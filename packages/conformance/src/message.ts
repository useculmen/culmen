import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/message";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { commands, server } from "vitest/browser";

export interface MessageContract extends SpecProps<typeof spec> {
  author: string;
  class?: string;
  title?: string;
  time?: string;
  edited?: boolean;
  replies?: number;
  onOpenReplies?: () => void;
  status?: "sending" | "failed";
  error?: string;
  onRetry?: () => void;
  children: string;
}

export type Render = (props: MessageContract, container: HTMLElement) => () => void;

const status = (root: HTMLElement) => root.querySelector(".culmen-message__status");

export function describeMessage(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (
    props: Omit<MessageContract, "author" | "children"> & Partial<MessageContract>,
  ) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 30rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ author: "Assistant", children: "Hello there.", ...props }, host));
    return host.querySelector("article")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Message in %s mode", (mode) => {
    test.each(propCases(spec).map((props) => [JSON.stringify(props), props] as const))(
      "%s passes axe",
      async (_, props) => {
        document.body.dataset.mode = mode;
        mount(props);
        const { violations } = await axe.run(document.body);
        expect(violations.map((violation) => violation.id)).toEqual([]);
      },
    );
  });

  describe("Message spec conformance", () => {
    test.each(propCases(spec).map((props) => [JSON.stringify(props), props] as const))(
      "renders the markup in the spec with %s",
      (_, props) => {
        const rendered = mount(props);
        const expected = document.createElement("div");
        disposers.push(
          renderMarkup(spec)({ ...props, author: "Assistant", children: "Hello there." }, expected),
        );
        expect(structure(rendered)).toEqual(structure(expected.firstElementChild!));
      },
    );

    test("renders the root part with its defaults", () => {
      const root = mount({});
      expect(root.localName).toBe(spec.parts.root.element);
      expect(root.dataset.from).toBe(spec.props.from.default);
      expect(root.hasAttribute("aria-busy")).toBe(false);
    });

    test("exposes every documented data attribute", () => {
      const root = mount({ streaming: true, continued: true });
      for (const attribute of spec.dataAttributes) expect(root.hasAttribute(attribute)).toBe(true);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount({}));
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("Message semantics", () => {
    test("marks a streaming message busy so it is announced once complete", () => {
      expect(mount({ streaming: true }).getAttribute("aria-busy")).toBe("true");
    });

    test("names the author in text that is hidden visually", () => {
      const author = mount({ author: "You", from: "user" }).querySelector(
        ".culmen-message__author",
      )!;
      expect(author.textContent).toBe("You");
      const { width, height } = author.getBoundingClientRect();
      expect(Math.max(width, height)).toBeLessThanOrEqual(1);
    });

    test("aligns the person's messages to the end and keeps the assistant's full width", () => {
      const user = mount({ from: "user", children: "Hi" }).getBoundingClientRect();
      const assistant = mount({}).getBoundingClientRect();
      expect(user.right).toBeCloseTo(assistant.right, 2);
      expect(user.width).toBeLessThan(assistant.width);
    });

    test("forwards class and native attributes to the root", () => {
      const root = mount({ class: "app-turn", title: "First turn" });
      expect(root.classList.contains("culmen-message")).toBe(true);
      expect(root.classList.contains("app-turn")).toBe(true);
      expect(root.title).toBe("First turn");
    });
  });

  describe.runIf(scripted)("Message from people", () => {
    test("shows who wrote it and when, and opens its replies", () => {
      let opened = 0;
      const root = mount({
        from: "person",
        author: "Ada",
        time: "2026-10-14T09:05:00Z",
        edited: true,
        replies: 3,
        onOpenReplies: () => (opened += 1),
      });
      expect(root.querySelector("time")!.dateTime).toBe("2026-10-14T09:05:00.000Z");
      expect(root.querySelector(".culmen-message__edited")!.textContent).toBe("Edited");
      expect(
        root.querySelector(".culmen-message__author")!.getBoundingClientRect().width,
      ).toBeGreaterThan(10);
      const replies = root.querySelector("button")!;
      expect(replies.textContent).toBe("3 replies");
      replies.click();
      expect(opened).toBe(1);
    });

    test("leaves out a time that is not a date, and a button that would do nothing", () => {
      const root = mount({ from: "person", author: "Ada", time: "soon", replies: 1 });
      expect(root.querySelector("time")).toBeNull();
      expect(root.querySelector("button")).toBeNull();
      expect(root.querySelector(".culmen-message__replies")!.textContent).toBe("1 reply");
    });

    test("says that a message is on its way, or why it failed, and tries again", () => {
      expect(status(mount({}))).toBeNull();
      expect(status(mount({ status: "sending", onRetry: () => {} }))!.textContent).toBe("Sending");
      expect(status(mount({ status: "failed" }))!.textContent).toBe("Not sent");
      let retried = 0;
      const root = mount({
        from: "user",
        status: "failed",
        error: "You are offline",
        onRetry: () => (retried += 1),
      });
      expect(status(root)!.textContent).toBe("You are offlineTry again");
      root.querySelector("button")!.click();
      expect(retried).toBe(1);
    });

    test.each(["light", "dark"])("a failed message passes axe in %s mode", async (mode) => {
      document.body.dataset.mode = mode;
      mount({ from: "user", status: "failed", onRetry: () => {} });
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });

    test("keeps the author for assistive technology when a message goes on", () => {
      const root = mount({ from: "person", author: "Ada", continued: true });
      const author = root.querySelector(".culmen-message__author")!;
      expect(author.textContent).toBe("Ada");
      expect(author.getBoundingClientRect().width).toBeLessThanOrEqual(1);
    });
  });

  describe("Message in forced colors", () => {
    test.runIf(server.browser === "chromium")(
      "keeps a visible boundary around the person's messages",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const style = getComputedStyle(mount({ from: "user" }));
          expect(style.borderTopStyle).toBe("solid");
          expect(style.borderTopColor).not.toBe("rgba(0, 0, 0, 0)");
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });
}
