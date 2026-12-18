import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/carousel";
import { propCases, type SpecProps } from "@culmen/core";
import { renderMarkup } from "./markup.ts";
import { expectNoAxeViolations, settle, shape } from "./overlay.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export const carouselFixture = ["Mountains", "Coast", "Forest"] as const;

export interface CarouselContract extends SpecProps<typeof spec> {
  class?: string;
  onPageChange?: (page: number) => void;
}

export type Render = (props: CarouselContract, container: HTMLElement) => () => void;

const part = (root: HTMLElement, name: string) =>
  root.querySelector<HTMLElement>(`.culmen-carousel__${name}`)!;
const all = (root: HTMLElement, name: string) => [
  ...root.querySelectorAll<HTMLElement>(`.culmen-carousel__${name}`),
];
const selected = (root: HTMLElement) =>
  all(root, "indicator").findIndex((indicator) => indicator.hasAttribute("data-selected"));
const until = (check: () => boolean) => vi.waitFor(() => expect(check()).toBe(true));

export function describeCarousel(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = async (overrides: Partial<CarouselContract> = {}) => {
    const host = document.createElement("main");
    host.style.cssText =
      "inline-size: 28rem; block-size: 16rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(overrides, host));
    await settle();
    return host.querySelector<HTMLElement>(".culmen-carousel")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const cases = propCases(spec).map((props) => [JSON.stringify(props), props] as const);

  describe.each(["light", "dark"])("Carousel in %s mode", (mode) => {
    test.each(cases)("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      await mount(props);
      await expectNoAxeViolations();
    });
  });

  describe("Carousel spec conformance", () => {
    test.each(cases)("renders the parts in the spec with %s", async (_, props) => {
      const rendered = await mount(props);
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)(props, expected));
      expect(shape(rendered, spec)).toEqual(shape(expected.firstElementChild!, spec));
    });

    test("names the carousel and each slide by its position", async () => {
      const root = await mount();
      expect(root.getAttribute("aria-roledescription")).toBe("carousel");
      expect(all(root, "item").map((item) => item.getAttribute("aria-label"))).toEqual([
        "1 of 3",
        "2 of 3",
        "3 of 3",
      ]);
      expect(all(root, "item").every((item) => item.ariaRoleDescription === "slide")).toBe(true);
    });

    test("defines every documented CSS variable", async () => {
      const style = getComputedStyle(await mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe.runIf(scripted)("Carousel behavior", () => {
    test("starts on the first slide with Previous disabled", async () => {
      const root = await mount();
      expect(selected(root)).toBe(0);
      expect(part(root, "previous").getAttribute("aria-disabled")).toBe("true");
      expect(part(root, "next").hasAttribute("aria-disabled")).toBe(false);
    });

    test("pages forward with Next and reports the page", async () => {
      const onPageChange = vi.fn();
      const root = await mount({ onPageChange });
      await userEvent.click(part(root, "next"));
      await until(() => selected(root) === 1);
      expect(onPageChange.mock.calls[0]![0]).toBe(2);
      await until(() => part(root, "viewport").scrollLeft > 0);
    });

    test("pages with the arrow keys from the viewport", async () => {
      const root = await mount();
      part(root, "viewport").focus();
      await userEvent.keyboard("{ArrowRight}");
      await until(() => selected(root) === 1);
      await userEvent.keyboard("{End}");
      await until(() => selected(root) === 2);
    });

    test("shows a slide from its indicator", async () => {
      const root = await mount();
      await userEvent.click(all(root, "indicator")[2]!);
      await until(() => selected(root) === 2);
      expect(part(root, "next").getAttribute("aria-disabled")).toBe("true");
    });

    test("keeps Previous enabled at the start when it loops", async () => {
      const root = await mount({ loop: true });
      expect(part(root, "previous").hasAttribute("aria-disabled")).toBe(false);
    });
  });

  describe("Carousel layout", () => {
    test("shows one slide per view by default", async () => {
      const root = await mount();
      const viewport = part(root, "viewport").getBoundingClientRect();
      const item = all(root, "item")[0]!.getBoundingClientRect();
      expect(Math.round(item.width)).toBe(Math.round(viewport.width));
    });

    test("fits the number of slides set by --culmen-carousel-per-view", async () => {
      const root = await mount();
      root.style.setProperty("--culmen-carousel-per-view", "2");
      root.style.setProperty("--culmen-carousel-gap", "0px");
      const viewport = part(root, "viewport").getBoundingClientRect();
      const item = all(root, "item")[0]!.getBoundingClientRect();
      expect(Math.round(item.width * 2)).toBe(Math.round(viewport.width));
    });

    test("stacks the slides when vertical", async () => {
      const [first, second] = all(await mount({ orientation: "vertical" }), "item").map((item) =>
        item.getBoundingClientRect(),
      );
      expect(second!.top).toBeGreaterThanOrEqual(first!.bottom);
    });

    test("meets the 24 by 24 CSS pixel target size", async () => {
      const root = await mount();
      for (const control of [
        part(root, "previous"),
        part(root, "next"),
        ...all(root, "indicator"),
      ]) {
        const { width, height } = control.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });

    test("forwards class to the root", async () => {
      const root = await mount({ class: "app-gallery" });
      expect(root.classList.contains("culmen-carousel")).toBe(true);
      expect(root.classList.contains("app-gallery")).toBe(true);
    });
  });

  describe("Carousel in forced colors", () => {
    test.runIf(server.browser === "chromium")(
      "marks the selected indicator in Highlight",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const indicators = all(await mount(), "indicator");
          await Promise.all(document.getAnimations().map((animation) => animation.finished));
          const [current, other] = indicators.map((indicator) =>
            getComputedStyle(indicator, "::before"),
          );
          const probe = document.createElement("span");
          probe.style.color = "Highlight";
          document.body.append(probe);
          expect(current!.backgroundColor).toBe(getComputedStyle(probe).color);
          expect(other!.backgroundColor).not.toBe(current!.backgroundColor);
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });
}
