import "@culmen/tokens/theme.css";
import { changedBy, type ComponentSpec } from "@culmen/core";
import type { DashboardChangeDetails, DashboardTile } from "@culmen/core/engines/dashboard";
import spec from "@culmen/core/specs/dashboard-grid";
import axe from "axe-core";
import { afterEach, beforeAll, describe, expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { renderMarkup, structure, type Structure } from "./markup.ts";

export const dashboardFixture: readonly DashboardTile[] = [
  { id: "visitors", label: "Visitors", x: 0, y: 0, width: 4, height: 2 },
  { id: "orders", label: "Orders", x: 4, y: 0, width: 4, height: 2 },
  { id: "refunds", label: "Refunds", x: 8, y: 0, width: 4, height: 2 },
  { id: "sales", label: "Sales by month", x: 0, y: 2, width: 12, height: 4 },
];

export interface DashboardGridContract {
  class?: string;
  readOnly?: boolean;
  defaultTiles?: readonly DashboardTile[];
  onTilesChange?: (tiles: readonly DashboardTile[], details: DashboardChangeDetails) => void;
}

export type Render = (props: DashboardGridContract, container: HTMLElement) => () => void;

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => name !== "data-slot" && name !== "style"),
  ),
  children: node.children.map(contract),
});

const watch = () => vi.fn<NonNullable<DashboardGridContract["onTilesChange"]>>();

const places = (tiles: readonly DashboardTile[]) =>
  Object.fromEntries(tiles.map(({ id, x, y, width, height }) => [id, [x, y, width, height]]));

const menuItem = (label: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
    (entry) => entry.textContent === label,
  );

const choose = async (label: string) => {
  await expect.poll(() => menuItem(label)).toBeDefined();
  await userEvent.click(menuItem(label)!);
};

const heard = () =>
  [...document.querySelectorAll('[aria-live], [role="alert"]')]
    .map((region) => region.textContent)
    .join(" ");

const focused = () => document.activeElement?.closest<HTMLElement>("[data-tile]")?.dataset["tile"];

const touchAction = (element: HTMLElement) => getComputedStyle(element).touchAction;

const pointer = (
  element: HTMLElement,
  type: "pointerdown" | "pointermove" | "pointerup",
  [x, y]: readonly [number, number],
  pointerType = "mouse",
) =>
  element.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: 1,
      isPrimary: true,
      pointerType,
      button: type === "pointermove" ? -1 : 0,
      buttons: type === "pointerup" ? 0 : 1,
      clientX: x,
      clientY: y,
    }),
  );

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

const press = async (element: HTMLElement, by: readonly [number, number], type = "mouse") => {
  const { x, y, width, height } = element.getBoundingClientRect();
  const from = [x + width / 2, y + height / 2] as const;
  pointer(element, "pointerdown", from, type);
  const to = [from[0] + by[0], from[1] + by[1]] as const;
  pointer(element, "pointermove", to, type);
  await frame();
  await frame();
  return () => pointer(element, "pointerup", to, type);
};

export function describeDashboardGrid(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  beforeAll(() => page.viewport(1280, 900));

  const mount = (props: DashboardGridContract = {}, width = 944) => {
    const host = document.createElement("main");
    host.style.cssText = `inline-size: ${width}px; background: var(--culmen-color-bg-canvas)`;
    document.body.append(host);
    disposers.push(render(props, host));
    const root = host.querySelector<HTMLElement>(".culmen-dashboard-grid")!;
    const tile = (id: string) => root.querySelector<HTMLElement>(`[data-tile="${id}"]`)!;
    const part = (id: string, name: string) =>
      tile(id).querySelector<HTMLElement>(`.culmen-dashboard-grid__${name}`)!;
    const box = (id: string) => {
      const { x, y, width: across, height } = tile(id).getBoundingClientRect();
      const { x: left, y: top } = host.getBoundingClientRect();
      return [x - left, y - top, across, height].map(Math.round);
    };
    const order = () =>
      [...root.querySelectorAll<HTMLElement>("[data-tile]")].map((entry) => entry.dataset["tile"]);
    const menu = (id: string) => part(id, "menu");
    return { host, root, tile, part, box, order, menu };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("DashboardGrid in %s mode", (mode) => {
    test.each([{}, { readOnly: true }])("%j passes axe", async (props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("DashboardGrid spec conformance", () => {
    test("renders the markup in the spec", () => {
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec as ComponentSpec)({}, expected));
      expect(contract(structure(mount().root))).toEqual(
        contract(structure(expected.firstElementChild!)),
      );
    });

    test("places tiles by cell, one gap apart", () => {
      const { box } = mount();
      expect(["visitors", "orders", "refunds", "sales"].map(box)).toEqual([
        [0, 0, 304, 128],
        [320, 0, 304, 128],
        [640, 0, 304, 128],
        [0, 144, 944, 272],
      ]);
    });

    test("puts the tiles in one column, in reading order, when the space is narrow", () => {
      const { box, root } = mount({}, 360);
      expect(["visitors", "orders", "refunds", "sales"].map(box)).toEqual([
        [0, 0, 360, 128],
        [0, 144, 360, 128],
        [0, 288, 360, 128],
        [0, 432, 360, 272],
      ]);
      expect(Math.round(root.getBoundingClientRect().height)).toBe(704);
    });

    test("starts at the right when the page reads from right to left", () => {
      document.documentElement.dir = "rtl";
      onTestFinished(() => document.documentElement.removeAttribute("dir"));
      const { box } = mount();
      expect(box("visitors")).toEqual([640, 0, 304, 128]);
      expect(box("refunds")).toEqual([0, 0, 304, 128]);
    });

    test("shows the controls of a tile while it holds the focus", () => {
      const { menu, part } = mount();
      const shown = () =>
        ["grip", "menu", "corner"].map((name) => getComputedStyle(part("orders", name)).opacity);
      if (matchMedia("(hover: hover)").matches) expect(shown()).toEqual(["0", "0", "0"]);
      menu("orders").focus();
      expect(shown()).toEqual(["1", "1", "1"]);
    });

    test("only the grip and the corner keep a finger from scrolling the page", () => {
      const { part, tile } = mount();
      expect([part("orders", "grip"), part("orders", "corner")].map(touchAction)).toEqual([
        "none",
        "none",
      ]);
      expect([tile("orders"), part("orders", "header")].map(touchAction)).toEqual(["auto", "auto"]);
    });

    test("defines every documented CSS variable and forwards class", () => {
      const { root } = mount({ class: "app-dashboard" });
      const style = getComputedStyle(root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
      expect(root.classList.contains("app-dashboard")).toBe(true);
    });
  });

  describe.runIf(scripted)("DashboardGrid from the keyboard", () => {
    test("Alt and an arrow key moves the tile, keeps its focus and says where it is", async () => {
      const onTilesChange = watch();
      const { menu, order } = mount({ onTilesChange });
      menu("sales").focus();
      await userEvent.keyboard("{Alt>}{ArrowUp}{/Alt}");
      await expect.poll(order).toEqual(["sales", "visitors", "orders", "refunds"]);
      expect(focused()).toBe("sales");
      await expect.poll(heard).toContain("Sales by month is now in column 1, row 1.");
      expect(onTilesChange).toHaveBeenCalledOnce();
      const [tiles, details] = onTilesChange.mock.calls[0]!;
      expect(places(tiles)).toEqual({
        visitors: [0, 4, 4, 2],
        orders: [4, 4, 4, 2],
        refunds: [8, 4, 4, 2],
        sales: [0, 0, 12, 4],
      });
      expect(details.change).toEqual({ type: "move", tile: "sales", before: dashboardFixture });
      expect(details.source).toBe("keyboard");
      expect(changedBy(details)).toBe("person");
      await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
      await expect.poll(order).toEqual(["visitors", "orders", "refunds", "sales"]);
      expect(focused()).toBe("sales");
    });

    test("sideways the tile trades places with its neighbor", async () => {
      const { menu, order } = mount();
      menu("visitors").focus();
      await userEvent.keyboard("{Alt>}{ArrowRight}{/Alt}");
      await expect.poll(order).toEqual(["orders", "visitors", "refunds", "sales"]);
      expect(focused()).toBe("visitors");
    });

    test("Alt, Shift and an arrow key resizes the tile and pushes others down", async () => {
      const onTilesChange = watch();
      const { menu, box } = mount({ onTilesChange });
      menu("visitors").focus();
      await userEvent.keyboard("{Alt>}{Shift>}{ArrowRight}{ArrowDown}{/Shift}{/Alt}");
      await expect.poll(() => box("visitors")).toEqual([0, 0, 384, 200]);
      expect(box("orders")).toEqual([320, 216, 304, 128]);
      expect(onTilesChange.mock.calls.map(([, { change }]) => change.type)).toEqual([
        "resize",
        "resize",
      ]);
      await expect.poll(heard).toContain("Visitors is now 5 wide and 3 high.");
    });

    test("a tile that cannot go further says so and changes nothing", async () => {
      const onTilesChange = watch();
      const { menu } = mount({ onTilesChange });
      menu("visitors").focus();
      await userEvent.keyboard("{Alt>}{ArrowLeft}{/Alt}");
      await expect.poll(heard).toContain("Visitors can't go further that way.");
      expect(onTilesChange).not.toHaveBeenCalled();
    });

    test("right-to-left, the arrow keys follow what people see", async () => {
      document.documentElement.dir = "rtl";
      onTestFinished(() => document.documentElement.removeAttribute("dir"));
      const { menu, box } = mount();
      menu("visitors").focus();
      await userEvent.keyboard("{Alt>}{ArrowLeft}{/Alt}");
      await expect.poll(() => box("visitors")).toEqual([320, 0, 304, 128]);
      await userEvent.keyboard("{Alt>}{Shift>}{ArrowLeft}{/Shift}{/Alt}");
      await expect.poll(() => box("visitors")).toEqual([240, 0, 384, 128]);
    });

    test("in one column, a tile moves in the order and only its height changes", async () => {
      const onTilesChange = watch();
      const { menu, order } = mount({ onTilesChange }, 360);
      menu("orders").focus();
      await userEvent.keyboard("{Alt>}{ArrowUp}{/Alt}");
      await expect.poll(order).toEqual(["orders", "visitors", "refunds", "sales"]);
      expect(focused()).toBe("orders");
      await expect.poll(heard).toContain("Orders is now 1 of 4.");
      expect(places(onTilesChange.mock.lastCall![0])).toEqual({
        ...places(dashboardFixture),
        orders: [0, 0, 4, 2],
        visitors: [4, 0, 4, 2],
      });
      await userEvent.keyboard("{Alt>}{ArrowLeft}{Shift>}{ArrowRight}{/Shift}{/Alt}");
      expect(onTilesChange).toHaveBeenCalledOnce();
      await userEvent.keyboard("{Alt>}{Shift>}{ArrowDown}{/Shift}{/Alt}");
      await expect.poll(heard).toContain("Orders is now 3 high.");
      expect(places(onTilesChange.mock.lastCall![0])["orders"]).toEqual([0, 0, 4, 3]);
    });

    test("Delete removes the tile, and focus goes to the next one, or to the text", async () => {
      const { root, menu, order } = mount();
      menu("orders").focus();
      await userEvent.keyboard("{Delete}");
      await expect.poll(order).toEqual(["visitors", "refunds", "sales"]);
      await expect.poll(heard).toContain("Removed Orders.");
      await expect.poll(focused).toBe("refunds");
      await userEvent.keyboard("{Delete}");
      await expect.poll(focused).toBe("sales");
      await userEvent.keyboard("{Delete}");
      await expect.poll(focused).toBe("visitors");
      await userEvent.keyboard("{Delete}");
      await expect.poll(() => document.activeElement!.textContent).toBe("No tiles yet");
      expect(root.contains(document.activeElement)).toBe(true);
    });
  });

  describe.runIf(scripted)("DashboardGrid from its menu", () => {
    test("moves, resizes and removes, and gives the focus back", async () => {
      const { menu, order, box } = mount();
      menu("orders").focus();
      await userEvent.keyboard("{Enter}");
      await choose("Move");
      await choose("Left");
      await expect.poll(order).toEqual(["orders", "visitors", "refunds", "sales"]);
      await choose("Down");
      await expect.poll(order).toEqual(["visitors", "refunds", "sales", "orders"]);
      await userEvent.keyboard("{Escape}{Escape}");
      await expect.poll(() => document.activeElement).toBe(menu("orders"));

      await userEvent.click(menu("orders"));
      await choose("Size");
      await choose("Wider");
      await choose("Taller");
      await expect.poll(() => box("orders").slice(2)).toEqual([384, 200]);
      await choose("Narrower");
      await choose("Shorter");
      await expect.poll(() => box("orders").slice(2)).toEqual([304, 128]);
      await userEvent.keyboard("{Escape}{Escape}");

      await userEvent.click(menu("refunds"));
      await choose("Remove");
      await expect.poll(order).toEqual(["visitors", "sales", "orders"]);
      await expect.poll(focused).toBe("sales");
    });

    test("offers no sideways steps in one column", async () => {
      const { menu } = mount({}, 360);
      await userEvent.click(menu("orders"));
      await choose("Size");
      await expect.poll(() => menuItem("Taller")).toBeDefined();
      expect([menuItem("Wider"), menuItem("Narrower")]).toEqual([undefined, undefined]);
    });
  });

  describe.runIf(scripted)("DashboardGrid with a pointer", () => {
    test("dragging the header moves the tile and shows where it lands", async () => {
      const onTilesChange = watch();
      const { root, tile, part, order, box } = mount({ onTilesChange });
      const title = part("sales", "title");
      const drop = await press(part("visitors", "title"), [320, 0]);
      expect(tile("visitors").dataset["dragging"]).toBe("move");
      const landing = root.querySelector<HTMLElement>(".culmen-dashboard-grid__landing")!;
      const { x } = root.getBoundingClientRect();
      expect(Math.round(landing.getBoundingClientRect().x - x)).toBe(320);
      expect(onTilesChange).not.toHaveBeenCalled();
      drop();
      await expect.poll(() => box("orders")).toEqual([320, 144, 304, 128]);
      expect(box("visitors")).toEqual([320, 0, 304, 128]);
      expect(landing.getBoundingClientRect().width).toBe(0);
      expect(onTilesChange).toHaveBeenCalledOnce();
      expect(onTilesChange.mock.calls[0]![1]).toMatchObject({ reason: "drag" });
      expect(order()).toEqual(["visitors", "refunds", "orders", "sales"]);
      expect(title.isConnected).toBe(true);
    });

    test("a mouse drag is a change by a person", async () => {
      const onTilesChange = watch();
      const { part } = mount({ onTilesChange });
      await userEvent.dragAndDrop(part("visitors", "title"), part("refunds", "title"), {
        steps: 8,
      } as object);
      expect(onTilesChange).toHaveBeenCalledOnce();
      const [tiles, details] = onTilesChange.mock.calls[0]!;
      expect(places(tiles)["visitors"]).toEqual([8, 0, 4, 2]);
      expect([details.source, changedBy(details)]).toEqual(["mouse", "person"]);
    });

    test("dragging the corner resizes the tile, within the grid", async () => {
      const onTilesChange = watch();
      const { tile, part, box } = mount({ onTilesChange });
      const quiet: string[] = [];
      const observer = new MutationObserver((records) =>
        quiet.push(...records.map(({ target }) => (target as HTMLElement).dataset["tile"]!)),
      );
      observer.observe(tile("visitors"), { attributes: true });
      const drop = await press(part("refunds", "corner"), [900, 90]);
      expect(quiet).toEqual([]);
      drop();
      await expect.poll(() => box("refunds")).toEqual([640, 0, 304, 200]);
      expect(places(onTilesChange.mock.calls[0]![0])["refunds"]).toEqual([8, 0, 4, 3]);
    });

    test("right-to-left, the corner on the left pulls the tile wider", async () => {
      document.documentElement.dir = "rtl";
      onTestFinished(() => document.documentElement.removeAttribute("dir"));
      const { part, box } = mount();
      (await press(part("visitors", "corner"), [-160, 0]))();
      await expect.poll(() => box("visitors")).toEqual([480, 0, 464, 128]);
    });

    test("in one column, a tile lands between the others and keeps its width", async () => {
      const onTilesChange = watch();
      const { part, order } = mount({ onTilesChange }, 360);
      (await press(part("visitors", "title"), [40, 200]))();
      await expect.poll(order).toEqual(["orders", "visitors", "refunds", "sales"]);
      expect(places(onTilesChange.mock.calls[0]![0])["visitors"]).toEqual([4, 0, 4, 2]);
      (await press(part("sales", "corner"), [-200, 80]))();
      await expect.poll(() => onTilesChange.mock.calls.length).toBe(2);
      expect(places(onTilesChange.mock.calls[1]![0])["sales"]).toEqual([0, 2, 12, 5]);
    });

    test("a finger drags from the grip and not from the rest of the header", async () => {
      const onTilesChange = watch();
      const { part, tile } = mount({ onTilesChange });
      const lift = await press(part("visitors", "title"), [320, 0], "touch");
      expect(tile("visitors").dataset["dragging"]).toBeUndefined();
      lift();
      (await press(part("visitors", "grip"), [320, 0], "touch"))();
      await expect.poll(() => onTilesChange.mock.calls.length).toBe(1);
    });

    test("Escape puts a dragged tile back", async () => {
      const onTilesChange = watch();
      const { root, part, box, tile } = mount({ onTilesChange });
      const drop = await press(part("visitors", "title"), [320, 200]);
      await userEvent.keyboard("{Escape}");
      drop();
      expect(["visitors", "orders"].map(box)).toEqual([
        [0, 0, 304, 128],
        [320, 0, 304, 128],
      ]);
      expect([tile("visitors"), root].map((element) => element.dataset["dragging"])).toEqual([
        undefined,
        undefined,
      ]);
      expect(onTilesChange).not.toHaveBeenCalled();
    });

    test("a refused drag puts every tile back, twice in a row", async () => {
      const onTilesChange = watch().mockImplementation((_tiles, details) => details.cancel());
      const { part, box } = mount({ onTilesChange });
      for (const calls of [1, 2]) {
        (await press(part("visitors", "title"), [320, 0]))();
        expect(onTilesChange).toHaveBeenCalledTimes(calls);
        expect(["visitors", "orders"].map(box)).toEqual([
          [0, 0, 304, 128],
          [320, 0, 304, 128],
        ]);
      }
    });
  });

  describe.runIf(scripted)("DashboardGrid and its app", () => {
    test("a refused change leaves the tiles as they were, twice in a row", async () => {
      const onTilesChange = watch().mockImplementation((_tiles, details) => details.cancel());
      const { menu, order } = mount({ onTilesChange });
      const before = order();
      menu("sales").focus();
      for (const calls of [1, 2]) {
        await userEvent.keyboard("{Alt>}{ArrowUp}{/Alt}");
        expect(onTilesChange).toHaveBeenCalledTimes(calls);
        expect(onTilesChange.mock.lastCall![1].change.before).toEqual(dashboardFixture);
        expect(order()).toEqual(before);
      }
      await userEvent.keyboard("{Delete}");
      expect(order()).toEqual(before);
      expect(focused()).toBe("sales");
    });

    test("read only shows the tiles and no way to change them", () => {
      const { root, order } = mount({ readOnly: true });
      expect(
        root.querySelectorAll("button, [data-grip], .culmen-dashboard-grid__corner"),
      ).toHaveLength(0);
      expect(order()).toHaveLength(4);
    });
  });
}
