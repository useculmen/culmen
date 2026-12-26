import spec from "@culmen/core/specs/link-list";
import { describe, expect, test } from "vitest";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

export const linkListFixture = [
  { label: "Sort order is lost on reload", href: "#issue=CUL-142", current: true },
  { label: "Add a phone layout", href: "#issue=CUL-143" },
  { label: "Export the table as a file", href: "#issue=CUL-144" },
] as const;

const links = (root: HTMLElement) => [...root.querySelectorAll<HTMLAnchorElement>("li > a")];

export function describeLinkList(render: Render) {
  const mount = describeStatic(spec, render);

  describe("LinkList", () => {
    test("renders each row as a link in a list", () => {
      const root = mount();
      expect(root.tagName).toBe("UL");
      expect(links(root).map((link) => [link.textContent, link.getAttribute("href")])).toEqual(
        linkListFixture.map((entry) => [entry.label, entry.href]),
      );
    });

    test("marks only the open row as current and sets it apart", () => {
      const [open, other] = links(mount());
      expect(open!.getAttribute("aria-current")).toBe("true");
      expect(other!.hasAttribute("aria-current")).toBe(false);
      expect(getComputedStyle(open!).backgroundColor).not.toBe(
        getComputedStyle(other!).backgroundColor,
      );
      expect(getComputedStyle(open!).color).not.toBe(getComputedStyle(other!).color);
      expect(getComputedStyle(open!).fontWeight).not.toBe(getComputedStyle(other!).fontWeight);
    });

    test("keeps each row at its own height in a taller list", () => {
      const root = mount();
      const natural = links(root)[0]!.getBoundingClientRect().height;
      root.style.blockSize = "40rem";
      expect(links(root)[0]!.getBoundingClientRect().height).toBe(natural);
    });

    test("skips rendering rows out of view when virtual and keeps them in the page", () => {
      const root = mount({ virtual: true });
      const item = root.querySelector<HTMLElement>("li")!;
      const style = getComputedStyle(item);
      expect(style.contentVisibility).toBe("auto");
      expect(parseFloat(style.containIntrinsicBlockSize.replace("auto", ""))).toBeGreaterThan(0);
      expect(getComputedStyle(mount().querySelector("li")!).contentVisibility).toBe("visible");
      expect(links(root)).toHaveLength(linkListFixture.length);
    });

    test("shows a focus ring on the focused link", () => {
      const link = links(mount())[1]!;
      link.focus({ focusVisible: true });
      expect(getComputedStyle(link).outlineStyle).toBe("solid");
    });
  });
}
