import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/sidebar";
import { propCases, type ChangeDetails, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { afterEach, describe, expect, onTestFinished, test, vi } from "vitest";
import { commands, page, server, userEvent } from "vitest/browser";

export const sidebarFixture = {
  group: "Workspace",
  items: [
    { label: "Inbox", href: "/inbox", current: true, badge: "3" },
    { label: "Projects", href: "/projects", sub: [{ label: "Culmen", href: "/projects/culmen" }] },
  ],
  trigger: "Sidebar",
} as const;

export interface SidebarContract extends SpecProps<typeof spec> {
  class?: string;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  action?: { focus?: () => HTMLElement; expanded?: boolean };
}

export type Render = (props: SidebarContract, container: HTMLElement) => () => void;

const kept = new Set(["class", "id", "role", "href", "type", "data-current", "data-sub"]);

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(
      ([name]) =>
        kept.has(name) ||
        (name.startsWith("data-") && spec.dataAttributes.includes(name as never)) ||
        (name.startsWith("aria-") && name !== "aria-keyshortcuts"),
    ),
  ),
  children: node.children.map(contract),
});

const sized = Object.assign(document.createElement("style"), {
  textContent: ".culmen-sidebar-provider { --culmen-sidebar-height: 24rem; }",
});

const sidebar = (root: HTMLElement) => root.querySelector<HTMLElement>(".culmen-sidebar")!;
const panel = (root: HTMLElement) => root.querySelector<HTMLElement>(".culmen-sidebar__panel")!;
const trigger = (root: HTMLElement) =>
  root.querySelector<HTMLButtonElement>(".culmen-sidebar__trigger")!;
const entries = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>(".culmen-sidebar__entry"),
];
const drawn = () => document.querySelector<HTMLElement>(".culmen-sidebar[data-narrow]");

const stay = (event: Event) => event.preventDefault();

const rem = (value: string) =>
  Number.parseFloat(value) * Number.parseFloat(getComputedStyle(document.documentElement).fontSize);

export function describeSidebar(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: SidebarContract = {}, width = "64rem") => {
    document.head.append(sized);
    const host = document.createElement("div");
    host.style.inlineSize = width;
    document.body.append(host);
    disposers.push(render(props, host));
    return host.querySelector<HTMLElement>(".culmen-sidebar-provider")!;
  };

  const openDrawer = async (props: SidebarContract) => {
    const root = mount(props, "30rem");
    await expect.poll(() => sidebar(root)).toBeNull();
    await userEvent.click(trigger(root));
    await expect.poll(drawn).not.toBeNull();
    return { root, button: drawn()!.querySelector<HTMLElement>("button.culmen-sidebar__entry")! };
  };

  afterEach(async () => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    sized.remove();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Sidebar in %s mode", (mode) => {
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

  describe("Sidebar spec conformance", () => {
    test.each(propCases(spec).map((props) => [JSON.stringify(props), props] as const))(
      "renders the markup in the spec with %s",
      (_, props) => {
        const rendered = mount(props);
        const expected = document.createElement("div");
        disposers.push(renderMarkup(spec)(props, expected));
        expect(contract(structure(rendered))).toEqual(
          contract(structure(expected.firstElementChild!)),
        );
      },
    );

    test("defaults to an expanded start sidebar labelled Main that collapses off canvas", () => {
      const nav = sidebar(mount());
      expect(nav.getAttribute("aria-label")).toBe("Main");
      expect(nav.dataset.side).toBe(spec.props.side.default);
      expect(nav.dataset.variant).toBe(spec.props.variant.default);
      expect(nav.dataset.collapsible).toBe(spec.props.collapsible.default);
      expect(nav.dataset.state).toBe("expanded");
    });

    test("marks one entry as the current page", () => {
      const current = mount().querySelectorAll('[aria-current="page"]');
      expect(current).toHaveLength(1);
      expect(current[0]!.textContent).toContain(sidebarFixture.items[0].label);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("Sidebar layout", () => {
    test("is as wide as --culmen-sidebar-width and as tall as --culmen-sidebar-height", () => {
      const root = mount();
      const style = getComputedStyle(root);
      const box = sidebar(root).getBoundingClientRect();
      expect(box.width).toBe(rem(style.getPropertyValue("--culmen-sidebar-width")));
      expect(box.height).toBe(rem(style.getPropertyValue("--culmen-sidebar-height")));
    });

    test("meets the 24 by 24 CSS pixel target size", () => {
      const root = mount();
      for (const target of [...entries(root), trigger(root)]) {
        const { width, height } = target.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });

    test("fills the current entry and no other", () => {
      const [current, other] = entries(mount()).map((entry) => getComputedStyle(entry));
      expect(current!.backgroundColor).not.toBe(other!.backgroundColor);
    });

    test("forwards class to the provider", () => {
      const root = mount({ class: "app-shell" });
      expect(root.classList.contains("culmen-sidebar-provider")).toBe(true);
      expect(root.classList.contains("app-shell")).toBe(true);
    });
  });

  describe.runIf(scripted)("Sidebar behavior", () => {
    test("collapses off canvas from the trigger and reports it", async () => {
      const onOpenChange = vi.fn();
      const root = mount({ onOpenChange });
      await userEvent.click(trigger(root));
      expect(onOpenChange).toHaveBeenLastCalledWith(false, expect.anything());
      expect(trigger(root).getAttribute("aria-expanded")).toBe("false");
      expect(sidebar(root).dataset.state).toBe("collapsed");
      await expect
        .poll(() => getComputedStyle(panel(root)).visibility, { timeout: 5000 })
        .toBe("hidden");
      await expect.poll(() => sidebar(root).getBoundingClientRect().width).toBe(0);
    });

    test("collapses to icon width", async () => {
      const root = mount({ collapsible: "icon", defaultOpen: false });
      const width = rem(getComputedStyle(root).getPropertyValue("--culmen-sidebar-width-icon"));
      await expect.poll(() => sidebar(root).getBoundingClientRect().width).toBe(width);
    });

    test("names an icon-only entry by its label and shows the label as a tooltip", async () => {
      const root = mount({ collapsible: "icon", defaultOpen: false });
      const [inbox] = entries(root);
      const label = inbox!.querySelector<HTMLElement>(".culmen-sidebar__label")!;
      expect(label.getBoundingClientRect().width).toBeLessThanOrEqual(1);
      await userEvent.hover(inbox!);
      const tooltip = await expect
        .poll(() => document.querySelector<HTMLElement>('[role="tooltip"]:not([hidden])'), {
          timeout: 2000,
        })
        .not.toBeNull()
        .then(() => document.querySelector<HTMLElement>('[role="tooltip"]:not([hidden])')!);
      expect(tooltip.textContent).toBe(sidebarFixture.items[0].label);
      expect(page.getByRole("link", { name: sidebarFixture.items[0].label }).element()).toBe(inbox);
    });

    test("never collapses when collapsible is none", async () => {
      const root = mount({ collapsible: "none", defaultOpen: false });
      expect(sidebar(root).dataset.state).toBe("expanded");
    });

    test("toggles with Mod+B", async () => {
      const root = mount();
      trigger(root).focus();
      await userEvent.keyboard("{Control>}b{/Control}");
      expect(sidebar(root).dataset.state).toBe("collapsed");
      expect(trigger(root).getAttribute("aria-keyshortcuts")).toMatch(/B$/);
    });

    test("opens as a drawer when narrower than its breakpoint and closes on a link", async () => {
      const root = mount({}, "30rem");
      await expect.poll(() => sidebar(root)).toBeNull();
      await userEvent.click(trigger(root));
      await expect.poll(drawn).not.toBeNull();
      expect(drawn()!.closest('[role="dialog"]')).not.toBeNull();
      window.addEventListener("click", stay);
      disposers.push(() => window.removeEventListener("click", stay));
      await userEvent.click(drawn()!.querySelector("a")!);
      await expect.poll(drawn).toBeNull();
    });
  });

  describe.runIf(scripted)("Sidebar buttons in the drawer", () => {
    test("closes on a button and gives the focus back to the trigger", async () => {
      const { root, button } = await openDrawer({ action: {} });
      await userEvent.click(button);
      await expect.poll(drawn).toBeNull();
      expect(document.activeElement).toBe(trigger(root));
    });

    test("puts the focus where the app wants it", async () => {
      const field = document.body.appendChild(document.createElement("input"));
      const { button } = await openDrawer({ action: { focus: () => field } });
      await userEvent.click(button);
      await expect.poll(drawn).toBeNull();
      await new Promise((resolve) => setTimeout(resolve, 60));
      expect(document.activeElement).toBe(field);
    });

    test("stays open for a button that opens more", async () => {
      const { button } = await openDrawer({ action: { expanded: false } });
      await userEvent.click(button);
      await new Promise((resolve) => setTimeout(resolve, 60));
      expect(drawn()).not.toBeNull();
    });
  });

  describe("Sidebar in forced colors", () => {
    test.runIf(server.browser === "chromium")("outlines the current entry", async () => {
      await commands.emulateForcedColors(true);
      try {
        const [current] = entries(mount());
        expect(getComputedStyle(current!).outlineStyle).toBe("solid");
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}

export const sidebarSectionsFixture = [
  {
    id: "pinned",
    label: "Pinned",
    chats: [
      { id: "launch", title: "Launch plan" },
      { id: "names", title: "Names", unread: true },
    ],
  },
  { id: "research", label: "Research", chats: [{ id: "prices", title: "Prices" }] },
] as const;

export interface SidebarSectionsContract {
  selecting: boolean;
  onSelect: () => void;
  onMenuKeyDown?: () => void;
  onChange?: (details: ChangeDetails) => void;
  collapsed?: boolean;
}

export type RenderSections = (props: SidebarSectionsContract, container: HTMLElement) => () => void;

const item = (name: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
    (found) => found.textContent === name,
  );

const texts = (elements: readonly HTMLElement[]) => elements.map((element) => element.textContent);

const pick = async (name: string) => {
  await expect.poll(() => item(name)).toBeDefined();
  await userEvent.click(item(name)!);
};

export function describeSidebarSections(render: RenderSections) {
  let dispose: (() => void) | undefined;
  document.body.classList.add("culmen");

  afterEach(() => {
    dispose?.();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const mount = (props: Partial<SidebarSectionsContract> = {}) => {
    const host = document.createElement("div");
    host.style.cssText = "inline-size: 64rem; --culmen-sidebar-breakpoint: 20rem";
    document.body.append(host);
    dispose = render({ selecting: false, onSelect: () => {}, ...props }, host);
    const named = (name: string) => host.querySelector<HTMLElement>(`[aria-label="${name}"]`)!;
    const labels = () => [...host.querySelectorAll<HTMLElement>(".culmen-sidebar__group-label")];
    const chosen = () =>
      [...host.querySelectorAll<HTMLInputElement>(":checked")].map((input) => input.value);
    return { host, named, labels, chosen };
  };

  describe("Sidebar sections", () => {
    test.each([
      ["light", false],
      ["dark", true],
    ] as const)("pass axe in %s mode, selecting: %s", async (mode, selecting) => {
      document.body.dataset.mode = mode;
      mount({ selecting });
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });

    test("open and close from the label", async () => {
      const { host, labels } = mount();
      const [pinned] = labels();
      expect(host.querySelectorAll("a")).toHaveLength(3);
      await userEvent.click(pinned!);
      expect(pinned!.getAttribute("aria-expanded")).toBe("false");
      expect(host.querySelectorAll("a")).toHaveLength(1);
      await userEvent.keyboard("{Enter}");
      expect(host.querySelectorAll("a")).toHaveLength(3);
    });

    test("keep the distance of a drag to the section, so its chats are not styled again", () => {
      const { host } = mount();
      const section = host.querySelector<HTMLElement>(".culmen-sidebar__section")!;
      section.dataset.dragging = "";
      section.style.setProperty("--drag-y", "20px");
      expect(getComputedStyle(section).translate).toBe("0px 20px");
      const chat = section.querySelector("a")!;
      expect(getComputedStyle(chat).getPropertyValue("--drag-y")).toBe("");
    });

    test("move from the menu of the handle, and keep focus on it", async () => {
      const { named, labels } = mount();
      const handle = named("Move Research");
      handle.focus();
      await userEvent.keyboard("{Enter}");
      await pick("Move up");
      await expect.poll(() => texts(labels())).toEqual(["Research", "Pinned"]);
      await expect.poll(() => texts(labels())).toEqual(["Research", "Pinned"]);
      await expect.poll(() => document.activeElement).toBe(handle);
    });

    test("move from the handle with Alt and an arrow key, which does not open its menu", async () => {
      const reasons: string[] = [];
      const { named, labels } = mount({ onChange: ({ reason }) => reasons.push(reason) });
      const handle = named("Move Pinned");
      handle.focus();
      await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
      await expect.poll(() => texts(labels())).toEqual(["Research", "Pinned"]);
      await expect.poll(() => document.activeElement).toBe(handle);
      await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
      expect(texts(labels())).toEqual(["Research", "Pinned"]);
      expect(handle.getAttribute("aria-expanded")).toBe("false");
      expect(reasons).toEqual(["move-key"]);
    });

    test("keep focus on a handle that moves up where the page cannot move nodes", async () => {
      const { moveBefore } = Element.prototype as { moveBefore?: unknown };
      Object.assign(Element.prototype, { moveBefore: undefined });
      onTestFinished(() => {
        Object.assign(Element.prototype, { moveBefore });
      });
      const { named, labels } = mount();
      const handle = named("Move Research");
      handle.focus();
      await userEvent.keyboard("{Alt>}{ArrowUp}{/Alt}");
      await expect.poll(() => texts(labels())).toEqual(["Research", "Pinned"]);
      await expect.poll(() => document.activeElement).toBe(handle);
    });

    test("move by dragging the handle, which does not open its menu", async () => {
      const { named, labels } = mount();
      await userEvent.dragAndDrop(named("Move Pinned"), named("Move Research"), {
        force: true,
        steps: 8,
        targetPosition: { x: 8, y: 40 },
      });
      await expect.poll(() => texts(labels())).toEqual(["Research", "Pinned"]);
      expect(named("Move Pinned").getAttribute("aria-expanded")).toBe("false");
    });

    test("make room for the section while it is dragged, and Escape puts it back", async () => {
      const { host, named, labels } = mount();
      const handle = named("Move Pinned");
      const { x, y } = handle.getBoundingClientRect();
      const end = labels()[1]!.getBoundingClientRect().bottom + 40;
      const point = (type: string, clientY: number) =>
        handle.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            pointerId: 1,
            isPrimary: true,
            pointerType: "mouse",
            buttons: 1,
            clientX: x + 4,
            clientY,
          }),
        );
      point("pointerdown", y + 4);
      point("pointermove", end);
      await expect.poll(() => texts(labels())).toEqual(["Research", "Pinned"]);
      expect(host.querySelectorAll(".culmen-sidebar__section[data-dragging]")).toHaveLength(1);
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => texts(labels())).toEqual(["Pinned", "Research"]);
      expect(host.querySelector("[data-dragging]")).toBeNull();
    });

    test("name an unread link", () => {
      const { host } = mount();
      const unread = [...host.querySelectorAll("a")].filter((link) =>
        link.querySelector('[aria-label="Unread"]'),
      );
      expect(texts(unread)).toEqual(["Names"]);
    });

    test("run an action from the menu of a row", async () => {
      const onSelect = vi.fn();
      const { named } = mount({ onSelect });
      const button = named("Actions for Names");
      button.focus();
      await userEvent.keyboard("{Enter}");
      await pick("Rename");
      expect(onSelect).toHaveBeenCalledOnce();
    });

    test("run no action while Enter is held, and call the app's own key handler", async () => {
      const onSelect = vi.fn();
      const onMenuKeyDown = vi.fn();
      const { named } = mount({ onSelect, onMenuKeyDown });
      const button = named("Actions for Names");
      button.focus();
      await userEvent.hover(button);
      await userEvent.keyboard("{Enter}");
      await expect.poll(() => item("Rename")).toBeDefined();
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => document.activeElement).toBe(button);
      onMenuKeyDown.mockClear();
      await userEvent.keyboard("{Enter>12/}");
      expect(onSelect).not.toHaveBeenCalled();
      expect(onMenuKeyDown).toHaveBeenCalled();
      expect(button.getAttribute("aria-expanded")).toBe("true");
    });

    test("stay as they are when the app refuses a change", async () => {
      const reasons: string[] = [];
      const { host, named, labels, chosen } = mount({
        selecting: true,
        onChange: (details) => {
          reasons.push(details.reason);
          if (reasons.length !== 3) details.cancel();
        },
      });
      await userEvent.click(labels()[0]!);
      expect(host.querySelectorAll("a")).toHaveLength(3);
      await userEvent.click(named("Select Names"));
      await expect.poll(chosen).toEqual([]);
      await userEvent.keyboard("{Shift>}");
      await userEvent.click(named("Select Prices"));
      await userEvent.keyboard("{/Shift}");
      await expect.poll(chosen).toEqual(["prices"]);
      await userEvent.click(named("Move Research"));
      await pick("Move up");
      await expect.poll(() => reasons.length).toBe(4);
      expect(reasons).toEqual(["trigger-press", "item-press", "item-press", "item-press"]);
      expect(texts(labels())).toEqual(["Pinned", "Research"]);
    });

    test("keep every link and its place in a sidebar of icons", () => {
      const { host } = mount({ collapsed: true });
      const icons = [...host.querySelectorAll(".culmen-sidebar__icon")];
      expect(icons).toHaveLength(3);
      expect(new Set(icons.map((icon) => icon.getBoundingClientRect().left)).size).toBe(1);
      const dot = host.querySelector(".culmen-sidebar__unread")!.getBoundingClientRect();
      expect(dot.width).toBeGreaterThan(4);
    });

    test.runIf(server.browser === "chromium")("show the actions of a row when needed", async () => {
      const { named, host } = mount();
      const row = named("Actions for Names").closest<HTMLElement>(".culmen-sidebar__actions")!;
      const opacity = () => getComputedStyle(row).opacity;
      await commands.movePointerAway();
      await expect.poll(opacity).toBe("0");
      await userEvent.hover(host.querySelectorAll("a")[1]!);
      await expect.poll(opacity).toBe("1");
      await commands.movePointerAway();
      await expect.poll(opacity).toBe("0");
      named("Actions for Names").focus();
      await expect.poll(opacity).toBe("1");
    });

    test("select rows, and every row since the last one with Shift", async () => {
      const { named, chosen, host } = mount({ selecting: true });
      await userEvent.click(host.querySelector("a")!, { force: true });
      expect(chosen()).toEqual(["launch"]);
      await userEvent.keyboard("{Shift>}");
      await userEvent.click(named("Select Prices"));
      await userEvent.keyboard("{/Shift}");
      await expect.poll(chosen).toEqual(["launch", "names", "prices"]);
      await userEvent.click(named("Select Names"));
      await expect.poll(chosen).toEqual(["launch", "prices"]);
    });

    test("select every row since the last one with Shift and Space", async () => {
      const { named, chosen } = mount({ selecting: true });
      named("Select Launch plan").focus();
      await userEvent.keyboard(" ");
      await expect.poll(chosen).toEqual(["launch"]);
      named("Select Prices").focus();
      await userEvent.keyboard("{Shift>} {/Shift}");
      await expect.poll(chosen).toEqual(["launch", "names", "prices"]);
    });

    test("forget the last row when selecting ends", async () => {
      const { named, chosen } = mount({ selecting: true });
      await userEvent.click(named("Select Launch plan"));
      await userEvent.click(named("Select chats"));
      await userEvent.click(named("Select chats"));
      await userEvent.keyboard("{Shift>}");
      await userEvent.click(named("Select Prices"));
      await userEvent.keyboard("{/Shift}");
      await expect.poll(chosen).toEqual(["launch", "prices"]);
    });

    test("have no checkbox until rows are being selected", () => {
      expect(mount().host.querySelector("input")).toBeNull();
    });
  });
}
