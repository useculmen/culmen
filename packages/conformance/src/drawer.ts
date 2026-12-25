import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/drawer";
import { propCases, type ChangeDetails, type SpecProps } from "@culmen/core";
import { renderMarkup } from "./markup.ts";
import {
  animationsDone,
  button,
  expectNoAxeViolations,
  isOpen,
  settle,
  shape,
  expectBodyScrolls,
  tallContent,
} from "./overlay.ts";
import { afterEach, beforeAll, describe, expect, onTestFinished, test, vi } from "vitest";
import { commands, page, server, userEvent } from "vitest/browser";

export interface DrawerContract extends SpecProps<typeof spec> {
  class?: string;
  title: string;
  description: string;
  titleId?: string;
  descriptionId?: string;
  defaultOpen?: boolean;
  isPlain?: boolean;
  isKeptMounted?: boolean;
  nested?: string;
  toast?: string;
  text?: string;
  actions?: readonly string[];
  onAction?: (action: string) => void;
  onExpandedChange?: (expanded: boolean, details: ChangeDetails) => void;
  snapPoints?: number[];
  onSnapPointChange?: (point: unknown) => void;
}

export type Render = (props: DrawerContract, container: HTMLElement) => () => void;

export const renderDrawerMarkup: Render = (props, container) => {
  const { defaultOpen, isPlain, ...given } = props;
  const dispose = renderMarkup(spec)(given, container);
  const root = container.querySelector<HTMLElement>(".culmen-drawer")!;
  const header = root.querySelector(".culmen-drawer__header")!;
  const dismiss = header.querySelector(".culmen-drawer__dismiss")!;
  const footer = root.querySelector(".culmen-drawer__footer")!;
  if (isPlain) {
    header.replaceWith(...header.querySelector(".culmen-drawer__heading")!.children);
    footer.replaceWith(button("Done", { popovertarget: root.id, popovertargetaction: "hide" }));
  } else {
    dismiss.setAttribute("popovertarget", root.id);
    dismiss.setAttribute("popovertargetaction", "hide");
    footer.append(button("Done", { popovertarget: root.id, popovertargetaction: "hide" }));
  }
  container.prepend(button("Filters", { popovertarget: root.id }));
  if (defaultOpen) root.showPopover();
  return () => {
    dispose();
    container.replaceChildren();
  };
};

const sides = spec.props.side.type;

const drawer = () => document.querySelector<HTMLElement>(".culmen-drawer");

const heightInTenths = () =>
  Math.round(10 * (1 - drawer()!.getBoundingClientRect().top / innerHeight));

const footerEnd = () =>
  Math.round(drawer()!.querySelector(".culmen-drawer__footer")!.getBoundingClientRect().bottom);

const drawerBody = () => drawer()!.querySelector<HTMLElement>(".culmen-drawer__body")!;

const open = () => isOpen(drawer()?.closest("[popover]") ?? null);

const pressAt = (x: number, y: number) =>
  userEvent.click(document.documentElement, { position: { x, y } });
const shownAction = (name: string) => page.getByRole("button", { name, exact: true });

export function describeDrawer(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  beforeAll(() => page.viewport(1280, 800));

  const mount = async (props: Partial<DrawerContract> = {}) => {
    const host = document.createElement("div");
    document.body.append(host);
    disposers.push(
      render({ title: "Filters", description: "Narrow the list of projects.", ...props }, host),
    );
    await settle();
    return host.querySelector<HTMLButtonElement>("button")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const cases = propCases(spec).map((props) => [JSON.stringify(props), props] as const);

  describe.each(["light", "dark"])("Drawer in %s mode", (mode) => {
    test.each(cases)("%s passes axe while open", async (_, props) => {
      document.body.dataset.mode = mode;
      await mount({ ...props, defaultOpen: true });
      await expectNoAxeViolations();
    });
  });

  describe("Drawer spec conformance", () => {
    test.each(cases)("renders the markup in the spec with %s", async (_, props) => {
      await mount({ ...props, defaultOpen: true });
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({ ...props, title: "", description: "" }, expected));
      expect(shape(drawer()!, spec)).toEqual(shape(expected.firstElementChild!, spec));
    });

    test("shows the open drawer in the top layer, named and described", async () => {
      await mount({ defaultOpen: true });
      await expect.poll(open, { timeout: 10_000 }).toBe(true);
      expect(drawer()!.dataset.side).toBe(spec.props.side.default);
      expect(drawer()!.getAttribute("role")).toBe(spec.a11y.role);
      expect(drawer()).toHaveAccessibleName("Filters");
      expect(drawer()).toHaveAccessibleDescription("Narrow the list of projects.");
    });

    test.each(sides)("sits at the %s edge of the viewport", async (side) => {
      await mount({ side, defaultOpen: true });
      const gap = side === "left" || side === "right" ? 8 : 0;
      const edge = () => {
        const rect = drawer()!.getBoundingClientRect();
        return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom }[side];
      };
      const expected = { left: gap, right: innerWidth - gap, top: 0, bottom: innerHeight }[side];
      await expect.poll(() => Math.round(edge())).toBe(expected);
    });

    test("keeps the same space on the free sides of a side drawer", async () => {
      await mount({ defaultOpen: true });
      await animationsDone();
      const { top, bottom } = drawer()!.getBoundingClientRect();
      expect([top, bottom]).toEqual([8, innerHeight - 8]);
    });

    test("widens with its size", async () => {
      const widths: number[] = [];
      for (const size of spec.props.size.type) {
        await mount({ size, defaultOpen: true });
        widths.push(drawer()!.offsetWidth);
        disposers.pop()!();
        document.body.replaceChildren();
      }
      expect(widths).toEqual([320, 384, 704, 1280]);
    });

    test.each(sides)("covers the screen from the %s at full size", async (side) => {
      await mount({ side, size: "full", defaultOpen: true });
      await animationsDone();
      const { left, top, width, height } = drawer()!.getBoundingClientRect();
      expect([left, top, width, height]).toEqual([0, 0, innerWidth, innerHeight]);
    });

    test("covers the screen at full size when an app sets its own space", async () => {
      await mount({ size: "full", defaultOpen: true });
      drawer()!.style.setProperty("--culmen-drawer-gap", "1rem");
      await animationsDone();
      expect(drawer()!.getBoundingClientRect().top).toBe(0);
    });

    test("sits against the edge of a phone, narrower than the screen", async () => {
      await page.viewport(360, 640);
      try {
        await mount({ defaultOpen: true });
        await animationsDone();
        const { width, right } = drawer()!.getBoundingClientRect();
        expect(width).toBeLessThan(360);
        expect(right).toBe(360);
      } finally {
        await page.viewport(1280, 800);
      }
    });

    test.runIf(scripted)("exposes every documented data attribute while open", async () => {
      await mount({ defaultOpen: true });
      for (const attribute of spec.dataAttributes)
        expect(drawer()!.hasAttribute(attribute)).toBe(true);
    });

    test("follows the pointer without easing while it is dragged", async () => {
      await mount({ defaultOpen: true });
      const root = drawer()!;
      expect(getComputedStyle(root).transitionDuration).not.toBe("0s");
      root.dataset.dragging = "";
      expect(getComputedStyle(root).transitionProperty).toBe("none");
    });

    test("scrolls only its body, between the header and the footer", async () => {
      await mount({ defaultOpen: true });
      const root = drawer()!;
      await animationsDone();
      const body = root.querySelector<HTMLElement>(".culmen-drawer__body")!;
      const [header, footer] = ["header", "footer"].map((part) =>
        root.querySelector(`.culmen-drawer__${part}`)!,
      );
      await expectBodyScrolls(root, body, [header!, footer!]);
      const { top, bottom } = body.getBoundingClientRect();
      expect(top).toBeCloseTo(header!.getBoundingClientRect().bottom, 0);
      expect(bottom).toBeCloseTo(footer!.getBoundingClientRect().top, 0);
    });

    test("scrolls as a whole on a short screen", async () => {
      await page.viewport(640, 320);
      try {
        await mount({ defaultOpen: true });
        const root = drawer()!;
        const body = root.querySelector<HTMLElement>(".culmen-drawer__body")!;
        body.append(tallContent());
        expect(root.scrollHeight).toBeGreaterThan(root.clientHeight);
        expect(body.scrollHeight).toBe(body.clientHeight);
      } finally {
        await page.viewport(1280, 800);
      }
    });

    test("defines every documented CSS variable", async () => {
      await mount({ defaultOpen: true });
      const style = getComputedStyle(drawer()!);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test.runIf(scripted)(
      "is still named and described by parts with an id of their own",
      async () => {
        await mount({ titleId: "app-title", descriptionId: "app-description", defaultOpen: true });
        const root = document.querySelector<HTMLElement>(".culmen-drawer")!;
        const title = root.querySelector<HTMLElement>("#app-title")!;
        expect(title.dataset["testid"]).toBe("title");
        await expect.poll(() => root.getAttribute("aria-labelledby")).toBe("app-title");
        expect(root).toHaveAccessibleName(title.textContent);
        expect(root).toHaveAccessibleDescription(
          root.querySelector("#app-description")!.textContent,
        );
      },
    );

    test("forwards class to the drawer", async () => {
      await mount({ class: "app-filters", defaultOpen: true });
      expect(drawer()!.classList).toContain("app-filters");
    });
  });

  describe("Drawer behavior", () => {
    test("opens from its trigger and closes with its close button", async () => {
      const trigger = await mount();
      await userEvent.click(trigger);
      await expect.poll(open, { timeout: 10_000 }).toBe(true);
      await userEvent.click(drawer()!.querySelector("button")!);
      await expect.poll(open).toBe(false);
    });

    test.runIf(scripted)(
      "moves focus inside, closes on Escape and returns focus to the trigger",
      async () => {
        const trigger = await mount();
        trigger.focus();
        await userEvent.keyboard("{Enter}");
        await expect.poll(open, { timeout: 10_000 }).toBe(true);
        expect(drawer()!.contains(document.activeElement)).toBe(true);
        await userEvent.keyboard("{Tab}");
        expect(drawer()!.contains(document.activeElement)).toBe(true);
        await userEvent.keyboard("{Escape}");
        await expect.poll(open).toBe(false);
        expect(document.activeElement).toBe(trigger);
      },
    );
  });

  test.runIf(scripted)("reads its long text from the keyboard as soon as it opens", async () => {
    const trigger = await mount({ text: "A long line of terms. ".repeat(400) });
    trigger.focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => document.activeElement).toBe(drawerBody());
    await userEvent.keyboard("{PageDown}");
    await expect.poll(() => drawerBody().scrollTop).toBeGreaterThan(100);
  });

  describe.runIf(scripted)("Drawer header", () => {
    test("stays open when the space beside it is pressed, and closes from the page", async () => {
      await mount({ defaultOpen: true });
      await animationsDone();
      await pressAt(innerWidth - 3, 400);
      await pressAt(innerWidth - 200, 3);
      await animationsDone();
      expect(open()).toBe(true);
      await pressAt(200, 400);
      await expect.poll(open).toBe(false);
    });

    test("covers the screen and goes back, from the same button", async () => {
      const onExpandedChange = vi.fn();
      await mount({ defaultOpen: true, onExpandedChange });
      const width = drawer()!.offsetWidth;
      await userEvent.click(shownAction("Expand"));
      await expect.poll(() => drawer()!.offsetWidth).toBe(innerWidth);
      expect(document.activeElement).toBe(shownAction("Exit full screen").element());
      await userEvent.click(shownAction("Exit full screen"));
      await expect.poll(() => drawer()!.offsetWidth).toBe(width);
      expect(onExpandedChange.mock.calls.map(([expanded]) => expanded)).toEqual([true, false]);
    });

    test("keeps its size when the app refuses", async () => {
      await mount({
        defaultOpen: true,
        onExpandedChange: (_, details) => details.cancel(),
      });
      await userEvent.click(shownAction("Expand"));
      await settle();
      expect(drawer()!.dataset.size).toBe("md");
    });

    test("opens at its own size after it was closed at full screen", async () => {
      const trigger = await mount({ onExpandedChange: vi.fn() });
      await userEvent.click(trigger);
      await userEvent.click(shownAction("Expand"));
      await userEvent.keyboard("{Escape}");
      await expect.poll(open).toBe(false);
      await userEvent.click(trigger);
      await expect.poll(() => drawer()?.dataset.size).toBe("md");
    });

    test("starts focus on the drawer, not on a header or footer button", async () => {
      const trigger = await mount({ actions: ["Download"] });
      trigger.focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => document.activeElement).toBe(drawer());
    });

    test("keeps long text at its start when a bottom drawer opens", async () => {
      const trigger = await mount({
        side: "bottom",
        snapPoints: [0.5, 0.9],
        text: "A long line of terms. ".repeat(400),
      });
      trigger.focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => document.activeElement).toBe(drawerBody());
      await new Promise((resolve) => setTimeout(resolve, 800));
      expect(drawerBody().scrollTop).toBe(0);
    });

    test("keeps long text at its start when a bottom drawer opens on a touch screen", async () => {
      const { matchMedia } = window;
      const spy = vi
        .spyOn(window, "matchMedia")
        .mockImplementation((query) =>
          matchMedia.call(window, query.replace("(hover: none) and (pointer: coarse)", "all")),
        );
      onTestFinished(() => spy.mockRestore());
      const trigger = await mount({ side: "bottom", text: "A long line of terms. ".repeat(400) });
      trigger.focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => document.activeElement).toBe(drawerBody());
      await new Promise((resolve) => setTimeout(resolve, 800));
      expect(drawerBody().scrollTop).toBe(0);
    });

    test("opens its menu once while Enter is held", async () => {
      const onAction = vi.fn();
      await mount({ defaultOpen: true, size: "sm", actions: ["Download", "Print"], onAction });
      const more = shownAction("More actions").element() as HTMLElement;
      more.focus();
      await userEvent.keyboard("{Enter>12/}");
      await expect.element(page.getByRole("menu")).toBeVisible();
      expect(onAction).not.toHaveBeenCalled();
    });

    test("runs its actions, which fold into a menu when it is narrow", async () => {
      const onAction = vi.fn();
      await mount({ defaultOpen: true, actions: ["Download", "Print"], onAction });
      await userEvent.click(shownAction("Download"));
      expect(shownAction("More actions").query()).toBeNull();
      disposers.pop()!();
      document.body.replaceChildren();
      await mount({ defaultOpen: true, size: "sm", actions: ["Download", "Print"], onAction });
      expect(shownAction("Download").query()).toBeNull();
      await userEvent.click(shownAction("More actions"));
      await userEvent.click(page.getByRole("menuitem", { name: "Print" }));
      expect(onAction.mock.calls.flat()).toEqual(["Download", "Print"]);
      expect(open()).toBe(true);
      await expect.poll(() => document.activeElement).toBe(shownAction("More actions").element());
    });
  });

  test.runIf(scripted)("rests at its set heights, moved by its handle and arrow keys", async () => {
    const onSnapPointChange = vi.fn();
    await mount({ defaultOpen: true, side: "bottom", snapPoints: [0.4, 0.8], onSnapPointChange });
    await expect.poll(heightInTenths).toBe(4);
    const handle = page.getByRole("button", { name: "Resize" });
    await userEvent.click(handle);
    await expect.poll(heightInTenths).toBe(8);
    (handle.element() as HTMLElement).focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(heightInTenths).toBe(4);
    expect(onSnapPointChange.mock.calls.flat()).toEqual([0.8, 0.4]);
  });

  test.runIf(scripted)(
    "keeps the footer on screen at each height, and expands from it",
    async () => {
      const onSnapPointChange = vi.fn();
      await mount({
        defaultOpen: true,
        side: "bottom",
        snapPoints: [0.4, 0.8],
        onSnapPointChange,
        onExpandedChange: vi.fn(),
      });
      await expect.poll(heightInTenths).toBe(4);
      await expect.poll(footerEnd).toBe(innerHeight);
      await userEvent.click(shownAction("Expand"));
      await expect.poll(heightInTenths).toBe(10);
      await expect.poll(footerEnd).toBe(innerHeight);
      await userEvent.click(shownAction("Exit full screen"));
      await expect.poll(heightInTenths).toBe(4);
      expect(onSnapPointChange).not.toHaveBeenCalled();
      await userEvent.click(shownAction("Resize"));
      await expect.poll(heightInTenths).toBe(8);
      await expect.poll(footerEnd).toBe(innerHeight);
      await userEvent.click(shownAction("Expand"));
      await expect.poll(heightInTenths).toBe(10);
      await userEvent.click(shownAction("Exit full screen"));
      await expect.poll(heightInTenths).toBe(8);
      await animationsDone();
      await expect.poll(footerEnd).toBe(innerHeight);
    },
  );

  test.runIf(scripted)(
    "starts again at its own size and first height when kept mounted",
    async () => {
      const trigger = await mount({
        side: "bottom",
        snapPoints: [0.4, 0.8],
        isKeptMounted: true,
        onExpandedChange: vi.fn(),
      });
      await userEvent.click(trigger);
      await expect.poll(heightInTenths).toBe(4);
      for (const change of ["Resize", "Expand"]) {
        await userEvent.click(shownAction(change));
        await expect.poll(heightInTenths).toBeGreaterThan(4);
        await userEvent.keyboard("{Escape}");
        await expect.poll(open).toBe(false);
        await userEvent.click(trigger);
        await expect.poll(heightInTenths).toBe(4);
        await expect.poll(footerEnd).toBe(innerHeight);
      }
    },
  );

  test.runIf(scripted)(
    "keeps its footer on screen when a height is taller than the screen",
    async () => {
      await mount({ defaultOpen: true, side: "bottom", snapPoints: [300, 2000] });
      await expect.poll(footerEnd).toBe(innerHeight);
    },
  );

  test.runIf(scripted)(
    "closes only the top drawer, and returns focus to the one below",
    async () => {
      await mount({ defaultOpen: true, nested: "Edit owner" });
      const inner = page.getByRole("dialog", { name: "Edit owner" });
      const opener = drawer()!.querySelector<HTMLElement>("[data-opens-nested]")!;
      for (const close of [
        () => userEvent.keyboard("{Escape}"),
        () => userEvent.click(inner.getByRole("button", { name: "Close" })),
      ]) {
        opener.focus();
        await userEvent.keyboard("{Enter}");
        await expect.element(inner).toBeVisible();
        await animationsDone();
        await close();
        await expect.poll(() => inner.query()).toBeNull();
        expect(open()).toBe(true);
        expect(document.activeElement).toBe(opener);
      }
    },
  );

  test.runIf(scripted).each(["left", "right", "bottom"] as const)(
    "keeps a toast above the footer of a %s drawer, however tall it is",
    async (side) => {
      await page.viewport(360, 800);
      try {
        const trigger = await mount({ side, toast: "Saved" });
        const toast = page.getByRole("listitem", { name: "Saved" });
        await expect.element(toast).toBeVisible();
        const toastEnd = () => toast.element().getBoundingClientRect().bottom;
        const atRest = toastEnd();
        trigger.focus();
        await userEvent.keyboard("{Enter}");
        await expect.poll(open, { timeout: 10_000 }).toBe(true);
        const footer = drawer()!.querySelector<HTMLElement>(".culmen-drawer__footer")!;
        for (const height of ["", "12rem"]) {
          footer.style.blockSize = height;
          await expect
            .poll(() => footer.getBoundingClientRect().top - toastEnd())
            .toBeGreaterThanOrEqual(0);
        }
        await userEvent.keyboard("{Escape}");
        await expect.poll(toastEnd).toBe(atRest);
      } finally {
        await page.viewport(1280, 800);
      }
    },
  );

  describe("Drawer in forced colors", () => {
    test.runIf(server.browser === "chromium")(
      "keeps a visible boundary on its inner edge",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          await mount({ defaultOpen: true });
          const style = getComputedStyle(drawer()!);
          expect(style.borderLeftStyle).toBe("solid");
          expect(Number.parseFloat(style.borderLeftWidth)).toBeGreaterThanOrEqual(1);
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });
}
