import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/breadcrumb";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { commands, server } from "vitest/browser";

export const breadcrumbFixture = [
  { label: "Home", href: "/" },
  { label: "Settings", href: "/settings" },
  { label: "Profile" },
] as const;

export interface BreadcrumbContract extends SpecProps<typeof spec> {
  class?: string;
}

export type Render = (props: BreadcrumbContract, container: HTMLElement) => () => void;

const items = (root: HTMLElement) => [...root.querySelectorAll("li")];

const targets = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>(".culmen-breadcrumb__link, .culmen-breadcrumb__page"),
];

const systemColor = (color: string) => {
  const span = document.createElement("span");
  span.style.color = color;
  document.body.append(span);
  return getComputedStyle(span).color;
};

export function describeBreadcrumb(render: Render) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: BreadcrumbContract = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 30rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(props, host));
    return host.querySelector<HTMLElement>(".culmen-breadcrumb")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Breadcrumb in %s mode", (mode) => {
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

  describe("Breadcrumb spec conformance", () => {
    test.each(propCases(spec).map((props) => [JSON.stringify(props), props] as const))(
      "renders the markup in the spec with %s",
      (_, props) => {
        const rendered = mount(props);
        const expected = document.createElement("div");
        disposers.push(renderMarkup(spec)(props, expected));
        expect(structure(rendered)).toEqual(structure(expected.firstElementChild!));
      },
    );

    test("defaults to the chevron separator and a Breadcrumb landmark", () => {
      const root = mount();
      expect(root.dataset.separator).toBe(spec.props.separator.default);
      expect(root.getAttribute("aria-label")).toBe("Breadcrumb");
    });

    test("marks only the last item as the current page, and not as a link", () => {
      const root = mount();
      const current = root.querySelectorAll('[aria-current="page"]');
      expect(current).toHaveLength(1);
      expect(current[0]!.closest("li")).toBe(items(root).at(-1));
      expect(current[0]!.matches("a[href]")).toBe(false);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("Breadcrumb layout", () => {
    test("draws separators between items without adding text", () => {
      for (const separator of spec.props.separator.type) {
        const root = mount({ separator });
        const [first, ...rest] = items(root);
        expect(getComputedStyle(first!, "::before").content).toBe("none");
        for (const item of rest) expect(getComputedStyle(item, "::before").content).toBe('""');
        expect(root.textContent).toBe(breadcrumbFixture.map((item) => item.label).join(""));
      }
    });

    test("shows the whole name of the current page when there is little room", () => {
      const root = mount();
      root.parentElement!.style.inlineSize = "8rem";
      const current = root.querySelector<HTMLElement>(".culmen-breadcrumb__page")!;
      current.textContent = "Quarterly planning for the support team";
      expect(current.scrollWidth).toBeLessThanOrEqual(current.clientWidth);
    });

    test("gives every link a target at least 24 CSS pixels tall", () => {
      for (const target of targets(mount()))
        expect(target.getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-trail" });
      expect(root.classList.contains("culmen-breadcrumb")).toBe(true);
      expect(root.classList.contains("app-trail")).toBe(true);
    });
  });

  describe("Breadcrumb in forced colors", () => {
    test.runIf(server.browser === "chromium")(
      "shows links in LinkText and the current page in CanvasText",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const root = mount();
          const [link, , page] = targets(root).map((target) => getComputedStyle(target).color);
          expect(link).toBe(systemColor("LinkText"));
          expect(page).toBe(systemColor("CanvasText"));
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });
}
