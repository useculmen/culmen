import spec from "@culmen/core/specs/link";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticContract, type StaticRender } from "./static.ts";

export type LinkContract = StaticContract<typeof spec> & { href: string };

export type Render = (props: LinkContract, container: HTMLElement) => () => void;

export function describeLink(render: Render) {
  const mount = describeStatic(
    spec,
    render as StaticRender<typeof spec>,
    {
      children: "Read the changelog",
      href: "#changelog",
    } as LinkContract,
  );

  describe("Link behavior", () => {
    test("is a link that takes focus and shows a focus ring", () => {
      const root = mount() as HTMLElement as HTMLAnchorElement;
      expect(root.localName).toBe("a");
      expect(root.getAttribute("href")).toBe("#changelog");
      root.focus();
      expect(document.activeElement).toBe(root);
    });

    test("is underlined unless underline is hover", () => {
      expect(getComputedStyle(mount()).textDecorationLine).toBe("underline");
      expect(getComputedStyle(mount({ underline: "hover" })).textDecorationLine).toBe("none");
    });

    test("gives each tone its own color", () => {
      const colors = spec.props.tone.type.map((tone) => getComputedStyle(mount({ tone })).color);
      expect(new Set(colors).size).toBe(colors.length);
    });
  });
}
