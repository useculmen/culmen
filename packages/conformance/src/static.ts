import "@culmen/tokens/theme.css";
import { propCases, type ComponentSpec, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";

export type StaticContract<S extends ComponentSpec> = SpecProps<S> & {
  class?: string;
  children?: string;
};

export type StaticRender<S extends ComponentSpec> = (
  props: StaticContract<S>,
  container: HTMLElement,
) => () => void;

const added = new Set(["data-slot", "data-loading-status"]);

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => !added.has(name)),
  ),
  children: node.children.map(contract),
});

export function describeStatic<
  S extends ComponentSpec,
  P extends StaticContract<S> = StaticContract<S>,
>(
  spec: S,
  render: (props: P, container: HTMLElement) => () => void,
  base: NoInfer<P> = {} as P,
  renderExpected: (props: P, container: HTMLElement) => () => void = renderMarkup(spec),
) {
  const disposers: (() => void)[] = [];
  const selector = `.${new DOMParser().parseFromString(spec.markup.html, "text/html").body.firstElementChild!.classList[0]}`;
  document.body.classList.add("culmen");

  const mount = (props: Partial<P> = {}, host: HTMLElement = document.createElement("main")) => {
    if (!host.isConnected) {
      host.style.background = "var(--culmen-color-bg-canvas)";
      host.style.color = "var(--culmen-color-fg-default)";
      document.body.append(host);
    }
    const before = new Set(host.querySelectorAll(selector));
    disposers.push(render({ ...base, ...props }, host));
    return [...host.querySelectorAll<HTMLElement>(selector)].find((node) => !before.has(node))!;
  };

  const cases = [{}, ...propCases(spec)].map(
    (props) => [JSON.stringify(props), { ...base, ...props } as P] as const,
  );

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])(`${spec.name} in %s mode`, (mode) => {
    test.each(cases)("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe(`${spec.name} spec conformance`, () => {
    test.each(cases)("renders the markup in the spec with %s", (_, props) => {
      const rendered = mount(props);
      const expected = document.createElement("div");
      disposers.push(renderExpected(props, expected));
      expect(contract(structure(rendered))).toEqual(
        contract(structure(expected.firstElementChild!)),
      );
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-class" } as Partial<P>);
      expect(root.matches(selector)).toBe(true);
      expect(root.classList.contains("app-class")).toBe(true);
    });
  });

  return mount;
}
