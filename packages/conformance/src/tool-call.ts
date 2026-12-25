import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/tool-call";
import {
  propCases,
  toolCallIcons,
  toolCallLabels,
  toolCallStatuses,
  type SpecProps,
} from "@culmen/core";
import axe from "axe-core";
import { drawnIcon, renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export interface ToolCallContract extends SpecProps<typeof spec> {
  tool: string;
  statusLabel?: string;
  open?: boolean;
  class?: string;
  title?: string;
  children?: string;
}

export type Render = (props: ToolCallContract, container: HTMLElement) => () => void;

export const renderToolCallMarkup: Render = ({ open, ...props }, container) => {
  const dispose = renderMarkup(spec)(props, container);
  container
    .querySelector(".culmen-tool-call__icon use")!
    .setAttribute("href", `#${toolCallIcons[props.status ?? spec.props.status.default].name}`);
  const isQuiet =
    props.status === "done" && [undefined, toolCallLabels.done].includes(props.statusLabel);
  container.querySelector("details")!.toggleAttribute("data-quiet", isQuiet);
  if (open) container.querySelector("details")!.open = true;
  return dispose;
};

export function describeToolCall(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (overrides: Partial<ToolCallContract>) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 24rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    const status = overrides.status ?? spec.props.status.default;
    const given = { tool: "search_docs", children: '{ "query": "tabs" }', ...overrides };
    disposers.push(
      render(scripted ? given : { statusLabel: toolCallLabels[status], ...given }, host),
    );
    return host.querySelector("details")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("ToolCall in %s mode", (mode) => {
    test.each(propCases(spec).map((props) => [JSON.stringify(props), props] as const))(
      "%s passes axe while open",
      async (_, props) => {
        document.body.dataset.mode = mode;
        mount({ ...props, open: true });
        const { violations } = await axe.run(document.body);
        expect(violations.map((violation) => violation.id)).toEqual([]);
      },
    );
  });

  describe("ToolCall spec conformance", () => {
    test.each(propCases(spec).map((props) => [JSON.stringify(props), props] as const))(
      "renders the markup in the spec with %s",
      (_, props) => {
        const rendered = mount(props);
        const expected = document.createElement("div");
        disposers.push(
          renderToolCallMarkup(
            {
              ...props,
              tool: "search_docs",
              statusLabel: toolCallLabels[props.status!],
              children: '{ "query": "tabs" }',
            },
            expected,
          ),
        );
        expect(structure(rendered)).toEqual(structure(expected.firstElementChild!));
      },
    );

    test("renders the root part with its defaults", () => {
      const root = mount({});
      expect(root.localName).toBe(spec.parts.root.element);
      expect(root.dataset.status).toBe(spec.props.status.default);
      expect(root.open).toBe(false);
    });

    test("exposes every documented data attribute", () => {
      const root = mount({ status: "done" });
      for (const attribute of spec.dataAttributes) expect(root.hasAttribute(attribute)).toBe(true);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount({}));
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("ToolCall behavior", () => {
    test.runIf(scripted).each(toolCallStatuses)(
      "labels the %s status in text by default",
      (status) => {
        expect(mount({ status }).querySelector('[role="status"]')!.textContent).toBe(
          toolCallLabels[status],
        );
      },
    );

    test("shows a done call by its check alone and keeps the word for a screen reader", () => {
      for (const status of toolCallStatuses) {
        const word = mount({ status }).querySelector('[role="status"]')!;
        expect(word.checkVisibility({ visibilityProperty: true })).toBe(true);
        expect(word.textContent).toBe(toolCallLabels[status]);
        expect(word.getBoundingClientRect().width > 1).toBe(status !== "done");
      }
    });

    test("always shows words that the app gives for a done call", () => {
      const word = mount({ status: "done", statusLabel: "3 results" }).querySelector(
        '[role="status"]',
      )!;
      expect(word.getBoundingClientRect().width).toBeGreaterThan(24);
    });

    test("shows a call that waits for a person in the warning color, not that of running work", () => {
      const probe = document.createElement("main");
      probe.style.color = "var(--culmen-color-warning-text)";
      document.body.append(probe);
      const waiting = mount({ status: "waiting" });
      const status = waiting.querySelector(".culmen-tool-call__status")!;
      expect(getComputedStyle(status).color).toBe(getComputedStyle(probe).color);
    });

    test("announces status changes through a status live region in the summary", () => {
      const status = mount({}).querySelector('[role="status"]')!;
      expect(status.closest("summary")).not.toBeNull();
    });

    test("shows a different status icon for every settled or waiting status, so color is never the only cue", () => {
      const icons = toolCallStatuses.map((status) => drawnIcon(mount({ status })));
      expect(icons).toEqual(toolCallStatuses.map((status) => toolCallIcons[status].name));
      const settled = new Set(icons.filter((_, index) => index !== 0));
      expect(settled.size).toBe(toolCallStatuses.length - 1);
    });

    test.runIf(server.browser === "chromium")(
      "keeps its icons still when the user prefers reduced motion",
      async () => {
        await commands.emulateReducedMotion(true);
        try {
          for (const status of toolCallStatuses)
            expect(
              getComputedStyle(mount({ status }).querySelector(".culmen-tool-call__icon")!)
                .animationName,
            ).toBe("none");
        } finally {
          await commands.emulateReducedMotion(false);
        }
      },
    );

    test("spins its icon only while the input streams or the tool runs", () => {
      const moving = toolCallStatuses.filter(
        (status) =>
          getComputedStyle(mount({ status }).querySelector(".culmen-tool-call__icon")!)
            .animationName !== "none",
      );
      expect(moving).toEqual(["preparing", "running"]);
    });

    test.each(["{Enter}", " "])("toggles its input and output with %s", async (key) => {
      const root = mount({ status: "done" });
      root.querySelector("summary")!.focus();
      await userEvent.keyboard(key);
      expect(root.open).toBe(true);
      await userEvent.keyboard(key);
      expect(root.open).toBe(false);
    });

    test("meets the 24 by 24 CSS pixel target size", () => {
      const { height } = mount({}).querySelector("summary")!.getBoundingClientRect();
      expect(height).toBeGreaterThanOrEqual(24);
    });

    test("forwards class and native attributes to the root", () => {
      const root = mount({ class: "app-tool", title: "Search the docs" });
      expect(root.classList.contains("culmen-tool-call")).toBe(true);
      expect(root.classList.contains("app-tool")).toBe(true);
      expect(root.title).toBe("Search the docs");
    });
  });

  describe("ToolCall in forced colors", () => {
    test.runIf(server.browser === "chromium")("keeps a visible boundary", async () => {
      await commands.emulateForcedColors(true);
      try {
        const style = getComputedStyle(mount({}));
        expect(style.borderTopStyle).toBe("solid");
        expect(style.borderTopColor).not.toBe("rgba(0, 0, 0, 0)");
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
