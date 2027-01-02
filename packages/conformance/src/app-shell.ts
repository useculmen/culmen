import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/app-shell";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { server, userEvent } from "vitest/browser";

export const appShellFixture = { header: "Culmen", main: "Dashboard" } as const;

export interface AppShellContract {
  class?: string;
}

export type Render = (props: AppShellContract, container: HTMLElement) => () => void;

const skip = (root: HTMLElement) =>
  root.querySelector<HTMLAnchorElement>(".culmen-app-shell__skip")!;
const main = (root: HTMLElement) => root.querySelector<HTMLElement>("main")!;

const scrolled = (root: HTMLElement) => {
  root.parentElement!.style.cssText = "";
  main(root).innerHTML =
    '<div class="bar"><button>Bold</button><button>Italic</button></div><p></p><button>Save</button><h2 id="plan">Plan</h2><p></p>';
  const bar = root.querySelector<HTMLElement>(".bar")!;
  bar.style.cssText = "position: sticky; inset-block-start: 3rem";
  for (const space of root.querySelectorAll("p")) space.style.blockSize = "120rem";
  return root;
};

const startsBelow = (target: HTMLElement, show: () => void) => {
  scrollBy(0, target.getBoundingClientRect().top);
  show();
  const header = document.querySelector("header")!.getBoundingClientRect();
  expect(target.getBoundingClientRect().top).toBeGreaterThanOrEqual(header.bottom);
};

export function describeAppShell(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: AppShellContract = {}) => {
    const host = document.createElement("div");
    host.style.cssText = "inline-size: 30rem; block-size: 16rem; overflow: auto";
    document.body.append(host);
    disposers.push(render(props, host));
    return host.querySelector<HTMLElement>(".culmen-app-shell")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("AppShell in %s mode", (mode) => {
    test("passes axe with the skip link shown", async () => {
      document.body.dataset.mode = mode;
      const root = mount();
      skip(root).focus();
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("AppShell spec conformance", () => {
    test("renders the markup in the spec", () => {
      const rendered = mount();
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({}, expected));
      expect(structure(rendered)).toEqual(structure(expected.firstElementChild!));
    });

    test("points the skip link at the main landmark", () => {
      const root = mount();
      expect(skip(root).getAttribute("href")).toBe(`#${main(root).id}`);
      expect(main(root).tabIndex).toBe(-1);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("AppShell behavior", () => {
    test("shows the skip link on the first Tab and moves focus to main", async () => {
      const root = mount();
      expect(getComputedStyle(skip(root)).clipPath).not.toBe("none");
      await userEvent.keyboard("{Tab}");
      expect(document.activeElement).toBe(skip(root));
      expect(getComputedStyle(skip(root)).clipPath).toBe("none");
      const box = skip(root).getBoundingClientRect();
      expect(box.top).toBeGreaterThanOrEqual(root.getBoundingClientRect().top);
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => document.activeElement).toBe(main(root));
    });

    test.runIf(scripted)("leaves the URL alone when the skip link moves focus", async () => {
      const before = location.href;
      history.replaceState(history.state, "", "#view=open");
      const root = mount();
      await userEvent.keyboard("{Tab}");
      await userEvent.keyboard("{Enter}");
      expect(document.activeElement).toBe(main(root));
      expect(location.hash).toBe("#view=open");
      history.replaceState(history.state, "", before);
    });

    test("keeps the header in view while the page scrolls", () => {
      const root = mount();
      main(root).style.blockSize = "60rem";
      const host = root.parentElement!;
      host.scrollTop = 400;
      const header = root.querySelector("header")!;
      expect(header.getBoundingClientRect().top).toBe(host.getBoundingClientRect().top);
    });

    test("keeps a linked heading clear of the header", () => {
      const heading = scrolled(mount()).querySelector("h2")!;
      startsBelow(heading, () => heading.scrollIntoView());
    });

    test.skipIf(server.browser === "webkit")("keeps a focused control clear of the header", () => {
      const button = scrolled(mount()).querySelector<HTMLElement>("p + button")!;
      startsBelow(button, () => button.focus());
    });

    test("leaves the page where it is while focus moves through sticky bars", () => {
      const root = scrolled(mount());
      root.querySelector("header")!.innerHTML = "<button>Menu</button><button>Search</button>";
      scrollTo(0, 600);
      for (const button of root.querySelectorAll<HTMLElement>("header button, .bar button")) {
        button.focus();
        expect(scrollY).toBe(600);
      }
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-frame" });
      expect(root.classList.contains("culmen-app-shell")).toBe(true);
      expect(root.classList.contains("app-frame")).toBe(true);
    });
  });
}
