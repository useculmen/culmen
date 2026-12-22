import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/avatar";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { commands, server } from "vitest/browser";

export const avatarFixture = {
  alt: "Ada Lovelace",
  fallback: "AL",
  image:
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'%3E%3Crect width='1' height='1' fill='%23888'/%3E%3C/svg%3E",
  broken: "/culmen-missing-avatar.png",
};

export interface AvatarContract extends SpecProps<typeof spec> {
  class?: string;
  src?: string;
}

export type Render = (props: AvatarContract, container: HTMLElement) => () => void;

const ignored = new Set(["data-loading-status", "data-slot", "style"]);

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => !ignored.has(name)),
  ),
  children: node.children.filter((child) => child.tag !== "img").map(contract),
});

export function describeAvatar(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: AvatarContract = {}) => {
    const host = document.createElement("main");
    host.style.background = "var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(props, host));
    return host.querySelector<HTMLElement>(".culmen-avatar")!;
  };

  const cases = [{}, ...propCases(spec)].map((props) => [JSON.stringify(props), props] as const);

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Avatar in %s mode", (mode) => {
    test.each(cases)("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("Avatar spec conformance", () => {
    test.each(cases)("renders the markup in the spec with %s", (_, props) => {
      const rendered = mount(props);
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)(props, expected));
      expect(contract(structure(rendered))).toEqual(
        contract(structure(expected.firstElementChild!)),
      );
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("Avatar layout", () => {
    test("stays round and grows with each size", () => {
      const sizes = spec.props.size.type.map((size) => mount({ size }).getBoundingClientRect());
      for (const { width, height } of sizes) expect(width).toBe(height);
      const widths = sizes.map(({ width }) => width);
      expect(widths).toEqual(widths.toSorted((a, b) => a - b));
      expect(new Set(widths).size).toBe(widths.length);
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-author" });
      expect(root.classList.contains("culmen-avatar")).toBe(true);
      expect(root.classList.contains("app-author")).toBe(true);
    });
  });

  describe.runIf(scripted)("Avatar behavior", () => {
    test("replaces the initials with the image once it loads", async () => {
      const root = mount({ src: avatarFixture.image });
      await expect.poll(() => root.dataset.loadingStatus).toBe("loaded");
      expect(root.querySelector(".culmen-avatar__fallback")).toBeNull();
      expect(root.getAttribute("aria-label")).toBe(avatarFixture.alt);
      expect(root.querySelector("img")!.getAttribute("alt")).toBe("");
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });

    test("keeps the initials when the image fails", async () => {
      const root = mount({ src: avatarFixture.broken });
      await expect.poll(() => root.dataset.loadingStatus).toBe("error");
      expect(root.querySelector(".culmen-avatar__fallback")!.textContent).toBe(
        avatarFixture.fallback,
      );
    });
  });

  describe("Avatar in forced colors", () => {
    test.runIf(server.browser === "chromium")("keeps a visible outline", async () => {
      await commands.emulateForcedColors(true);
      try {
        expect(getComputedStyle(mount()).borderTopStyle).toBe("solid");
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
