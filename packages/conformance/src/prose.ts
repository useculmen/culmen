import spec from "@culmen/core/specs/prose";
import { describe, expect, test } from "vitest";
import { spacing, spacingOfItsSize } from "./letter-spacing.ts";
import { describeStatic, type StaticRender } from "./static.ts";

export type Render = StaticRender<typeof spec>;

const fontSizes = (root: Element, selector: string) =>
  [...root.querySelectorAll(selector)].map((element) =>
    parseFloat(getComputedStyle(element).fontSize),
  );

const read = (root: Element, selector = ".culmen-test, .culmen-test *") =>
  [...root.querySelectorAll(selector)].map((element) => {
    const { display, fontSize, color, borderTopWidth, paddingTop } = getComputedStyle(element);
    return { display, fontSize, color, borderTopWidth, paddingTop };
  });

export function describeProse(render: Render) {
  const mount = describeStatic(spec, render, { children: "Uploads are more reliable." });

  const layout = (html: string, width: string, size: "md" | "lg" = "md") => {
    const host = document.createElement("main");
    host.style.inlineSize = width;
    document.body.append(host);
    const root = mount({ size }, host);
    root.innerHTML = html;
    return root;
  };

  const headings = "<h1>One</h1><h2>Two</h2><h3>Three</h3><p>Text</p>";

  describe("Prose layout", () => {
    test("sets every step larger at the large size", () => {
      const [md, lg] = spec.props.size.type.map((size) =>
        fontSizes(layout(headings, "40rem", size), "h1, h2, h3, p"),
      );
      expect(lg!.every((size, index) => size > md![index]!)).toBe(true);
    });

    test.each([
      ["md", "40rem", 1],
      ["lg", "40rem", 3],
      ["lg", "20rem", 2],
    ] as const)(
      "spaces the letters of a heading by its size at %s in %s",
      (size, width, tightened) => {
        const shown = [...layout(headings, width, size).children];
        expect(shown.map(spacing)).toEqual(shown.map(spacingOfItsSize));
        expect(shown.filter((element) => spacing(element) < 0)).toHaveLength(tightened);
      },
    );

    test("keeps the letters of code in a heading apart", () => {
      const root = layout("<h1>Run <code>pnpm check</code></h1>", "40rem", "lg");
      expect(spacing(root.querySelector("code")!)).toBe(0);
    });

    test("makes large headings smaller in a narrow column and leaves the text alone", () => {
      const wide = fontSizes(layout(headings, "40rem", "lg"), "h1, h2, h3, p");
      const narrow = fontSizes(layout(headings, "20rem", "lg"), "h1, h2, h3, p");
      expect(narrow.slice(0, 3).every((size, index) => size < wide[index]!)).toBe(true);
      expect(narrow[3]).toBe(wide[3]);
      expect(fontSizes(layout(headings, "20rem"), "h1, h2, h3, p")).toEqual(
        fontSizes(layout(headings, "40rem"), "h1, h2, h3, p"),
      );
    });

    test("keeps its width beside other content", () => {
      const host = document.createElement("main");
      host.style.cssText = "display: flex; flex-direction: column; align-items: start";
      document.body.append(host);
      expect(mount({ size: "lg" }, host).offsetWidth).toBe(host.clientWidth);
    });

    test("moves nothing when a block is added", () => {
      const root = layout(`${headings}<ul><li>One</li></ul>`, "40rem");
      const place = () =>
        [...root.querySelectorAll("*")].map((element) => element.getBoundingClientRect().top);
      const before = place();
      root.insertAdjacentHTML("beforeend", "<blockquote><p>Quote</p></blockquote><p>End</p>");
      expect(place().slice(0, before.length)).toEqual(before);
    });

    test("leaves a component and what is in it alone", () => {
      const parts =
        '<h2 class="culmen-test">Two<a href="#a">Link</a></h2><table class="culmen-test"><tbody><tr><td>One</td></tr></tbody></table>';
      const root = layout(`<p>Text</p>${parts}`, "40rem");
      const plain = document.createElement("div");
      plain.style.font = getComputedStyle(root).font;
      plain.style.color = getComputedStyle(root).color;
      plain.innerHTML = parts;
      root.parentElement!.append(plain);
      expect(read(root)).toEqual(read(plain));
    });

    test.each([
      ["", ""],
      ['<div class="culmen-card">', "</div>"],
    ])("lets another Prose inside %s keep its own size and look", (open, close) => {
      const inner =
        '<div class="culmen-prose" data-size="md"><h1>One</h1><table><tbody><tr><td>1</td></tr></tbody></table><blockquote><p>Q</p></blockquote></div>';
      const outer = layout(`<p>Text</p>${open}${inner}${close}`, "20rem", "lg");
      const nested = outer.querySelector(".culmen-prose")!;
      expect(read(nested, "*")).toEqual(read(layout(inner, "20rem").firstElementChild!, "*"));
      expect(fontSizes(nested, "h1, p")).toEqual([20, 14]);
      expect(getComputedStyle(nested.querySelector("td")!).borderTopWidth).toBe("1px");
    });

    test("leaves an open dialog in the middle of the screen", () => {
      const root = layout(
        '<p>Text</p><dialog class="culmen-test" style="border: 0"></dialog>',
        "40rem",
      );
      const dialog = root.querySelector("dialog")!;
      dialog.showModal();
      const { top, bottom } = dialog.getBoundingClientRect();
      expect(Math.abs(top - (innerHeight - bottom))).toBeLessThan(2);
    });

    test("keeps a gap above a component that sets its own margin", () => {
      const root = layout('<p>Text</p><div class="culmen-heading">Part</div>', "40rem");
      expect(getComputedStyle(root.lastElementChild!).marginTop).toBe("12px");
    });
  });
}
