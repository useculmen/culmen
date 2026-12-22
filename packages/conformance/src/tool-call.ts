import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/tool-call";
import {
  propCases,
  toolCallIcons,
  toolCallLabels,
  toolCallStates,
  type SpecProps,
} from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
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
    .setAttribute("href", `#${toolCallIcons[props.state ?? spec.props.state.default]}`);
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
    const state = overrides.state ?? spec.props.state.default;
    const given = { tool: "search_docs", children: '{ "query": "tabs" }', ...overrides };
    disposers.push(
      render(scripted ? given : { statusLabel: toolCallLabels[state], ...given }, host),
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
              statusLabel: toolCallLabels[props.state!],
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
      expect(root.dataset.state).toBe(spec.props.state.default);
      expect(root.open).toBe(false);
    });

    test("exposes every documented data attribute", () => {
      const root = mount({});
      for (const attribute of spec.dataAttributes) expect(root.hasAttribute(attribute)).toBe(true);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount({}));
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("ToolCall behavior", () => {
    test.runIf(scripted).each(toolCallStates)("labels the %s state in text by default", (state) => {
      expect(mount({ state }).querySelector('[role="status"]')!.textContent).toBe(
        toolCallLabels[state],
      );
    });

    test("announces state changes through a status live region in the summary", () => {
      const status = mount({}).querySelector('[role="status"]')!;
      expect(status.closest("summary")).not.toBeNull();
    });

    test("shows a different status icon for every settled or waiting state, so color is never the only cue", () => {
      const icons = toolCallStates.map(
        (state) =>
          mount({ state })
            .querySelector(".culmen-tool-call__icon use")!
            .getAttribute("href")!
            .split("#")[1],
      );
      expect(icons).toEqual(toolCallStates.map((state) => toolCallIcons[state]));
      const settled = new Set(icons.filter((_, index) => index !== 0));
      expect(settled.size).toBe(toolCallStates.length - 1);
    });

    test.runIf(server.browser === "chromium")(
      "keeps its icons still when the user prefers reduced motion",
      async () => {
        await commands.emulateReducedMotion(true);
        try {
          for (const state of toolCallStates)
            expect(
              getComputedStyle(mount({ state }).querySelector(".culmen-tool-call__icon")!)
                .animationName,
            ).toBe("none");
        } finally {
          await commands.emulateReducedMotion(false);
        }
      },
    );

    test("spins its icon only while the input streams or the tool runs", () => {
      const moving = toolCallStates.filter(
        (state) =>
          getComputedStyle(mount({ state }).querySelector(".culmen-tool-call__icon")!)
            .animationName !== "none",
      );
      expect(moving).toEqual(["input-streaming", "running"]);
    });

    test.each(["{Enter}", " "])("toggles its input and output with %s", async (key) => {
      const root = mount({ state: "succeeded" });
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
