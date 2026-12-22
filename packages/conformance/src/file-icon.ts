import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/file-icon";
import { propCases, type SpecProps } from "@culmen/core";
import { fileTypeIcon } from "@culmen/icons";
import fileIconSprite from "@culmen/icons/files.svg?url";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";

export { fileIconSprite };

export interface FileIconContract extends SpecProps<typeof spec> {
  class?: string;
  name: string;
  label?: string;
}

export type Render = (props: FileIconContract, container: HTMLElement) => () => void;

export const renderFileIconMarkup: Render = ({ name, label, ...props }, container) => {
  const dispose = renderMarkup(spec)(
    { ...props, href: `${fileIconSprite}#${fileTypeIcon(name)}` },
    container,
  );
  const root = container.querySelector(".culmen-file-icon")!;
  if (label !== undefined) {
    root.removeAttribute("aria-hidden");
    root.setAttribute("role", "img");
    root.setAttribute("aria-label", label);
  }
  return dispose;
};

export function describeFileIcon(render: Render) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: Partial<FileIconContract> = {}, host = document.createElement("main")) => {
    host.style.background = "var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ name: "index.ts", ...props }, host));
    return host.lastElementChild as SVGSVGElement;
  };

  const cases = [{}, ...propCases(spec)].flatMap((props) => [
    [JSON.stringify(props), { name: "app.tsx", ...props }] as const,
    [
      JSON.stringify({ ...props, label: "TypeScript React file" }),
      { name: "app.tsx", ...props, label: "TypeScript React file" },
    ] as const,
  ]);

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("FileIcon in %s mode", (mode) => {
    test.each(cases)("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("FileIcon spec conformance", () => {
    test.each(cases)("renders the markup in the spec with %s", (_, props) => {
      const rendered = mount(props);
      const expected = document.createElement("div");
      disposers.push(renderFileIconMarkup(props, expected));
      expect(structure(rendered)).toEqual(structure(expected.firstElementChild!));
    });

    test("draws the glyph for its file's type, also from a path", () => {
      expect(
        mount({ name: "packages/app/Dockerfile" }).querySelector("use")!.getAttribute("href"),
      ).toBe(`${fileIconSprite}#docker`);
    });

    test("is hidden from assistive technology without a label", () => {
      const root = mount();
      expect(root.getAttribute("aria-hidden")).toBe("true");
      expect(root.hasAttribute("role")).toBe(false);
    });

    test("is an image named by its label", () => {
      const root = mount({ label: "TypeScript file" });
      expect(root.getAttribute("role")).toBe("img");
      expect(root.getAttribute("aria-label")).toBe("TypeScript file");
      expect(root.hasAttribute("aria-hidden")).toBe(false);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("FileIcon layout", () => {
    test("grows with each size and follows the text size", () => {
      const host = document.createElement("main");
      host.style.fontSize = "20px";
      const icons = spec.props.size.type.map((size) => mount({ size }, host));
      const widths = icons.map((icon) => icon.getBoundingClientRect().width);
      const heights = icons.map((icon) => icon.getBoundingClientRect().height);
      expect(widths).toEqual([20, 25, 30]);
      expect(heights).toEqual(widths);
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-file-icon" });
      expect(root.classList.contains("culmen-file-icon")).toBe(true);
      expect(root.classList.contains("app-file-icon")).toBe(true);
    });
  });
}
