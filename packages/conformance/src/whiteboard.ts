import "@culmen/tokens/theme.css";
import { changedBy, type ComponentSpec } from "@culmen/core";
import type { WhiteboardContent, WhiteboardItem } from "@culmen/core/engines/whiteboard";
import type { WhiteboardChangeDetails } from "@culmen/core/engines/whiteboard-primitive";
import spec from "@culmen/core/specs/whiteboard";
import axe from "axe-core";
import { afterEach, beforeAll, describe, expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { launchBoard } from "./samples/whiteboard.ts";
import { renderMarkup, structure, type Structure } from "./markup.ts";

export interface WhiteboardContract {
  class?: string;
  readOnly?: boolean;
  defaultBoard?: WhiteboardContent<WhiteboardItem>;
  defaultSelection?: readonly string[];
  onBoardChange?: (
    board: WhiteboardContent<WhiteboardItem>,
    details: WhiteboardChangeDetails,
  ) => void;
}

export type RenderGiven = (
  board: WhiteboardContent<WhiteboardItem>,
  container: HTMLElement,
) => { set: (board: WhiteboardContent<WhiteboardItem>) => void; dispose: () => void };

export type Render = (props: WhiteboardContract, container: HTMLElement) => () => void;

const ignored = new Set(["data-slot", "style"]);

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => !ignored.has(name)),
  ),
  children: node.children
    .filter(({ tag, attributes }) => tag !== "div" || attributes["class"])
    .map(contract),
});

const watch = () => vi.fn<NonNullable<WhiteboardContract["onBoardChange"]>>();

const menuItem = (label: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
    (entry) => entry.textContent === label,
  );

const choose = async (label: string) => {
  await expect.poll(() => menuItem(label)).toBeDefined();
  await userEvent.click(menuItem(label)!);
};

const focused = () =>
  document.activeElement!.getAttribute("aria-label") ?? document.activeElement!.textContent;

const violated = async () => {
  const { violations } = await axe.run(document.body);
  return violations.map(({ id }) => id);
};

const heard = () =>
  [
    ...document.querySelectorAll(
      '[aria-live="assertive"], [role="alert"], [data-ui-sdk-announcer="assertive"]',
    ),
  ]
    .map((region) => region.textContent)
    .join(" ");

interface Spot {
  x: number;
  y: number;
}

const press = (type: string, target: Element, { x, y }: Spot, more: PointerEventInit = {}) =>
  target.dispatchEvent(
    new PointerEvent(type, {
      clientX: x,
      clientY: y,
      pointerId: 1,
      pointerType: "mouse",
      isPrimary: true,
      buttons: type === "pointerup" ? 0 : 1,
      bubbles: true,
      cancelable: true,
      ...more,
    }),
  );

const drag = (from: Spot, to: Spot, more?: PointerEventInit) => {
  const target = document.elementFromPoint(from.x, from.y)!;
  press("pointerdown", target, from, more);
  for (const share of [0.2, 0.6, 1])
    press(
      "pointermove",
      target,
      { x: from.x + share * (to.x - from.x), y: from.y + share * (to.y - from.y) },
      more,
    );
  press("pointerup", target, to, more);
};

const without = (id: string): WhiteboardContent<WhiteboardItem> => ({
  ...launchBoard,
  objects: launchBoard.objects.filter((object) => object.id !== id),
});

export function describeWhiteboard(
  render: Render,
  { scripted = true, renderGiven }: { scripted?: boolean; renderGiven?: RenderGiven } = {},
) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  beforeAll(() => page.viewport(1280, 800));

  const mount = (
    props: WhiteboardContract = {},
    draw: (host: HTMLElement) => () => void = (host) => render(props, host),
  ) => {
    const host = document.createElement("main");
    host.style.cssText =
      "inline-size: 60rem; block-size: 32rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(draw(host));
    const root = host.querySelector<HTMLElement>(".culmen-whiteboard")!;
    const objects = () => [...root.querySelectorAll<HTMLElement>("[data-object]")];
    const object = (label: string) => objects().find((entry) => entry.ariaLabel === label)!;
    const button = (label: string) => root.querySelector<HTMLElement>(`[aria-label="${label}"]`)!;
    const box = (label: string) => {
      const { x, y, width, height } = object(label).getBoundingClientRect();
      return [x, y, width, height].map(Math.round);
    };
    const middle = (label: string): Spot => {
      const [x, y, width, height] = box(label) as [number, number, number, number];
      return { x: x + width / 2, y: y + height / 2 };
    };
    const selected = () =>
      objects()
        .filter((entry) => entry.ariaSelected === "true")
        .map((entry) => entry.dataset["object"]);
    const labels = () => objects().map((entry) => entry.ariaLabel);
    const at = (x: number, y: number): Spot => {
      const frame = root.getBoundingClientRect();
      return { x: frame.x + x, y: frame.y + y };
    };
    return { root, objects, object, button, box, middle, selected, labels, at };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const mountGiven = () => {
    let set: (board: WhiteboardContent<WhiteboardItem>) => void;
    const mounted = mount({}, (host) => {
      const given = renderGiven!(launchBoard, host);
      ({ set } = given);
      return given.dispose;
    });
    return { ...mounted, set: set! };
  };

  describe.each(["light", "dark"])("Whiteboard in %s mode", (mode) => {
    test.each([{}, { readOnly: true }])("%j passes axe", async (props) => {
      document.body.dataset.mode = mode;
      mount(props);
      expect(await violated()).toEqual([]);
    });

    test.runIf(scripted)("a selection and an open text field pass axe", async () => {
      document.body.dataset.mode = mode;
      const { object } = mount({ defaultSelection: ["plan"] });
      expect(await violated()).toEqual([]);
      object("Rectangle: Plan").focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(focused).toBe("Rectangle text");
      expect(await violated()).toEqual([]);
    });
  });

  describe("Whiteboard spec conformance", () => {
    test("renders the markup in the spec", () => {
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec as ComponentSpec)({}, expected));
      expect(contract(structure(mount().root))).toEqual(
        contract(structure(expected.firstElementChild!)),
      );
    });

    test("the objects take one tab stop and say their place", () => {
      const { objects } = mount();
      expect(objects().filter(({ tabIndex }) => tabIndex >= 0)).toHaveLength(1);
      expect(objects().map((entry) => `${entry.ariaPosInSet}/${entry.ariaSetSize}`)).toEqual([
        "1/7",
        "2/7",
        "3/7",
        "4/7",
        "5/7",
        "6/7",
        "7/7",
      ]);
    });

    test("defines every documented CSS variable and forwards class", () => {
      const { root } = mount({ class: "app-board" });
      const style = getComputedStyle(root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
      expect(root.classList.contains("app-board")).toBe(true);
    });
  });

  describe.runIf(scripted)("Whiteboard from the keyboard", () => {
    test("the arrow keys go to the nearest object that way", async () => {
      const { object } = mount();
      object("Text: Next release").focus();
      const visited: (string | null)[] = [];
      for (const key of ["ArrowDown", "ArrowRight", "ArrowDown", "Home", "End"]) {
        await userEvent.keyboard(`{${key}}`);
        visited.push(focused());
      }
      expect(visited).toEqual([
        "Rectangle: Plan",
        "Diamond: Ready?",
        "Ellipse: Ship",
        "Frame: What went well",
        "Ellipse: Ship",
      ]);
    });

    test("Alt and an arrow key moves the object, and it keeps focus", async () => {
      const onBoardChange = watch();
      const { object, box } = mount({ onBoardChange });
      const [x, y, ...size] = box("Rectangle: Plan");
      object("Rectangle: Plan").focus();
      await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
      await expect.poll(() => box("Rectangle: Plan")).toEqual([x, y! + 8, ...size]);
      expect(focused()).toBe("Rectangle: Plan");
      expect(onBoardChange).toHaveBeenCalledOnce();
      const [, details] = onBoardChange.mock.calls[0]!;
      expect(details.change.objects).toEqual([
        { type: "changed", id: "plan", before: { x: 496, y: 56 }, after: { x: 496, y: 64 } },
      ]);
      expect(details.source).toBe("keyboard");
      expect(changedBy(details)).toBe("person");
      await expect.poll(heard).toContain("Moved Rectangle: Plan.");
    });

    test("a frame moves with what it holds", async () => {
      const { object, box } = mount();
      const before = box("Note: Docs were ready first");
      object("Frame: What went well").focus();
      await userEvent.keyboard("{Alt>}{ArrowRight}{/Alt}");
      await expect
        .poll(() => box("Note: Docs were ready first"))
        .toEqual([before[0]! + 8, ...before.slice(1)]);
    });

    test("N adds a note in view, ready to write in, and Escape finishes it", async () => {
      const onBoardChange = watch();
      const { object, labels } = mount({ onBoardChange });
      object("Rectangle: Plan").focus();
      await userEvent.keyboard("n");
      await expect.poll(focused).toBe("Note text");
      await userEvent.keyboard("Ask{Enter}twice{Escape}");
      await expect.poll(focused).toBe("Note: Ask\ntwice");
      expect(labels()).toHaveLength(8);
      expect(onBoardChange.mock.calls.map(([, { reason }]) => reason)).toEqual([
        "add",
        "edit-text",
      ]);
      expect(onBoardChange.mock.lastCall![0].objects.at(-1)).toMatchObject({
        kind: "note",
        text: "Ask\ntwice",
        width: 192,
      });
    });

    test("a note grows when its smallest text does not fit", async () => {
      const { object, box } = mount();
      object("Note: Docs were ready first").focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(focused).toBe("Note text");
      await userEvent.fill(document.activeElement!, "word ".repeat(200));
      await userEvent.keyboard("{Escape}");
      await expect.poll(focused).toContain("Note: word word");
      const [, , width, height] = box(focused()!);
      expect(width).toBe(184);
      expect(height).toBeGreaterThan(184);
      const text = document.activeElement!.firstElementChild!;
      expect(text.scrollHeight).toBeLessThanOrEqual(text.clientHeight + 1);
    });

    test("text that is left empty goes away again, and undo does not bring it back", async () => {
      const { object, button, labels } = mount();
      object("Rectangle: Plan").focus();
      await userEvent.keyboard("t");
      await expect.poll(focused).toBe("Text text");
      await userEvent.keyboard("{Escape}");
      await expect.poll(labels).toHaveLength(7);
      await expect.poll(() => document.activeElement!.getAttribute("role")).toBe("option");
      expect(button("Undo").getAttribute("aria-disabled")).toBe("true");
    });

    test("Enter edits the text, and a frame's name ends at Enter", async () => {
      const { object, labels } = mount();
      object("Frame: What went well").focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(focused).toBe("Frame text");
      await userEvent.keyboard("Wins{Enter}");
      await expect.poll(focused).toBe("Frame: Wins");
      expect(labels()).toContain("Frame: Wins");
    });

    test("Space selects, and Delete removes what is selected", async () => {
      const { object, selected, labels } = mount();
      object("Rectangle: Plan").focus();
      await userEvent.keyboard(" {ArrowRight} ");
      expect(selected()).toEqual(["plan", "ready"]);
      await userEvent.keyboard("{Delete}");
      await expect.poll(labels).toHaveLength(5);
      await expect.poll(heard).toContain("Removed 2 objects.");
      await expect.poll(() => document.activeElement!.getAttribute("role")).toBe("option");
    });

    test("removing everything leaves focus on the tools", async () => {
      const { root, object, labels } = mount();
      object("Rectangle: Plan").focus();
      await userEvent.keyboard("{Control>}a{/Control}{Delete}");
      await expect.poll(labels).toEqual([]);
      await expect.poll(focused).toBe("Select");
      expect(root.textContent).toContain("Nothing here yet");
    });

    test("undo and redo go through the changes, by key and by button", async () => {
      const { object, button, labels, selected } = mount();
      object("Rectangle: Plan").focus();
      await userEvent.keyboard("{Delete}");
      await expect.poll(labels).toHaveLength(6);
      await userEvent.keyboard("{Control>}z{/Control}");
      await expect.poll(labels).toHaveLength(7);
      await userEvent.click(button("Redo"));
      await expect.poll(labels).toHaveLength(6);
      await userEvent.click(button("Undo"));
      await expect.poll(labels).toHaveLength(7);
      expect(button("Undo").getAttribute("aria-disabled")).toBe("true");
      expect(selected()).toEqual([]);
    });

    test("undoing an added note keeps focus on the board", async () => {
      const { object, labels } = mount();
      object("Rectangle: Plan").focus();
      await userEvent.keyboard("n");
      await expect.poll(focused).toBe("Note text");
      await userEvent.keyboard("{Escape}");
      await expect.poll(focused).toBe("Note, empty");
      await userEvent.keyboard("{Control>}z{/Control}");
      await expect.poll(labels).toHaveLength(7);
      await expect.poll(() => document.activeElement!.getAttribute("role")).toBe("option");
    });

    test("a moved object stays in view", async () => {
      const { root, object } = mount();
      object("Rectangle: Plan").focus();
      await userEvent.keyboard("{Alt>}{Shift>}{ArrowDown>15/}{/Shift}{/Alt}");
      await expect
        .poll(
          () =>
            object("Rectangle: Plan").getBoundingClientRect().bottom <
            root.getBoundingClientRect().bottom,
        )
        .toBe(true);
    });

    test("right-to-left keeps the board as it is", () => {
      const { box } = mount();
      const before = box("Rectangle: Plan");
      document.documentElement.dir = "rtl";
      onTestFinished(() => document.documentElement.removeAttribute("dir"));
      expect(box("Rectangle: Plan").slice(1)).toEqual(before.slice(1));
      const selection = mount({ defaultSelection: ["plan"] });
      const frame = selection.root
        .querySelector(".culmen-whiteboard__selection")!
        .getBoundingClientRect();
      expect(selection.box("Rectangle: Plan")[0]).toBe(Math.round(frame.x));
    });

    test("the bracket keys change what is on top", async () => {
      const { object } = mount();
      const layer = (label: string) => Number(getComputedStyle(object(label)).zIndex);
      object("Rectangle: Plan").focus();
      expect(layer("Rectangle: Plan")).toBeLessThan(layer("Diamond: Ready?"));
      await userEvent.keyboard("]");
      await expect.poll(() => layer("Rectangle: Plan") > layer("Diamond: Ready?")).toBe(true);
    });

    test("the handle resizes the selection", async () => {
      const { button, box } = mount({ defaultSelection: ["plan"] });
      const [x, y, width, height] = box("Rectangle: Plan");
      button("Resize with the arrow keys").focus();
      await userEvent.keyboard("{ArrowRight}{Shift>}{ArrowDown}{/Shift}");
      await expect.poll(() => box("Rectangle: Plan")).toEqual([x, y, width! + 8, height! + 40]);
    });

    test("a board to read has no tools and changes nothing", async () => {
      const onBoardChange = watch();
      const { root, object, labels, middle } = mount({ readOnly: true, onBoardChange });
      expect(root.querySelector(".culmen-whiteboard__tools")).toBeNull();
      object("Rectangle: Plan").focus();
      await userEvent.keyboard("n{Alt>}{ArrowDown}{/Alt}{Enter}{Delete}");
      const from = middle("Diamond: Ready?");
      drag(from, { x: from.x + 40, y: from.y });
      expect(labels()).toHaveLength(7);
      expect(onBoardChange).not.toHaveBeenCalled();
    });
  });

  describe.runIf(scripted)("Whiteboard by pointer", () => {
    test("a drag moves the object once, on drop", async () => {
      const onBoardChange = watch();
      const { box, middle, selected } = mount({ onBoardChange });
      const [x, y, ...size] = box("Ellipse: Ship");
      const from = middle("Ellipse: Ship");
      drag(from, { x: from.x - 100, y: from.y + 90 }, { altKey: true });
      await expect.poll(() => box("Ellipse: Ship")).toEqual([x! - 100, y! + 90, ...size]);
      expect(onBoardChange).toHaveBeenCalledOnce();
      expect(selected()).toEqual(["ship"]);
    });

    test("a dragged object lines up with one that is near", async () => {
      const { box, middle } = mount();
      const from = middle("Rectangle: Plan");
      const [left] = box("Text: Next release");
      drag(from, { x: from.x + 3, y: from.y + 140 });
      await expect.poll(() => box("Rectangle: Plan")[1]! > 200).toBe(true);
      expect(box("Rectangle: Plan")[0]).toBe(left);
    });

    test("an object goes into the frame it is dropped on, and leaves it again", async () => {
      const onBoardChange = watch();
      const { middle } = mount({ onBoardChange });
      const parent = () =>
        onBoardChange.mock.lastCall?.[0].objects.find(({ id }) => id === "plan")?.parent;
      const start = middle("Rectangle: Plan");
      drag(start, middle("Note: Docs were ready first"));
      await expect.poll(parent).toBe("ideas");
      drag(middle("Rectangle: Plan"), start);
      await expect.poll(parent).toBeUndefined();
      expect(onBoardChange).toHaveBeenCalledTimes(2);
    });

    test("a drag on a corner resizes everything that is selected", async () => {
      const { root, box } = mount({ defaultSelection: ["ready", "ship"] });
      const before = box("Ellipse: Ship");
      const corner = root.querySelector('[data-side="se"]')!.getBoundingClientRect();
      const from = { x: corner.x + corner.width / 2, y: corner.y + corner.height / 2 };
      drag(from, { x: from.x + 40, y: from.y + 64 }, { altKey: true });
      await expect.poll(() => box("Ellipse: Ship")[2]).toBe(before[2]! + 40);
      expect(box("Diamond: Ready?")[2]).toBe(200);
      expect(box("Ellipse: Ship")[3]).toBe(100);
    });

    test("a tool draws an object by dragging", async () => {
      const { button, at, labels } = mount();
      await userEvent.click(button("Ellipse"));
      expect(button("Ellipse").getAttribute("aria-pressed")).toBe("true");
      drag(at(200, 400), at(320, 460), { altKey: true });
      await expect.poll(focused).toBe("Ellipse text");
      expect(button("Select").getAttribute("aria-pressed")).toBe("true");
      await userEvent.keyboard("Later{Escape}");
      await expect.poll(labels).toContain("Ellipse: Later");
    });

    test("a tool places an object where the board is pressed", async () => {
      const { root, button, at, box } = mount();
      await userEvent.click(button("Note"));
      const spot = at(700, 400);
      root
        .querySelector(".culmen-whiteboard__surface")!
        .dispatchEvent(
          new MouseEvent("click", { clientX: spot.x, clientY: spot.y, detail: 1, bubbles: true }),
        );
      await expect.poll(focused).toBe("Note text");
      await userEvent.keyboard("Here{Escape}");
      await expect.poll(() => box("Note: Here").slice(2)).toEqual([192, 192]);
    });

    test("a new frame takes the objects it is drawn around", async () => {
      const onBoardChange = watch();
      const { button, box, at } = mount({ onBoardChange });
      const [x, y, width, height] = box("Ellipse: Ship") as [number, number, number, number];
      const frame = at(0, 0);
      await userEvent.click(button("Frame"));
      drag(
        at(x - frame.x + width + 12, y - frame.y + height + 12),
        at(x - frame.x - 12, y - frame.y - 12),
        { altKey: true },
      );
      await expect.poll(() => onBoardChange.mock.calls.length).toBe(1);
      const { objects } = onBoardChange.mock.lastCall![0];
      const made = objects.find(({ id, kind }) => kind === "frame" && id !== "ideas")!;
      expect(objects.find(({ id }) => id === "ship")!.parent).toBe(made.id);
      expect(objects.find(({ id }) => id === "plan")!.parent).toBeUndefined();
    });

    test("a drag with Shift selects what it touches", async () => {
      const { at, box, selected } = mount();
      const [x, y] = box("Rectangle: Plan");
      const origin = at(0, 0);
      drag(
        at(x! - origin.x - 20, y! - origin.y + 200),
        at(x! - origin.x + 40, y! - origin.y + 20),
        {
          shiftKey: true,
        },
      );
      await expect.poll(selected).toEqual(["plan"]);
      expect(focused()).toBe("Rectangle: Plan");
    });

    test("a drag with Shift that starts in a frame leaves the frame out", async () => {
      const { at, box, selected } = mount();
      const [x, y, , height] = box("Frame: What went well");
      const origin = at(0, 0);
      drag(
        at(x! - origin.x + 60, y! - origin.y + height! - 15),
        at(x! - origin.x + 90, y! - origin.y + height! - 80),
        { shiftKey: true },
      );
      await expect.poll(selected).toEqual(["beta"]);
    });

    test("a double click edits the text", async () => {
      const { object, labels } = mount();
      await userEvent.dblClick(object("Diamond: Ready?"));
      await expect.poll(focused).toBe("Diamond text");
      await userEvent.keyboard("Go?");
      await userEvent.click(object("Rectangle: Plan"));
      await expect.poll(labels).toContain("Diamond: Go?");
    });

    test("the app can refuse a change", async () => {
      const { box, middle } = mount({ onBoardChange: (_board, details) => details.cancel() });
      const before = box("Ellipse: Ship");
      const from = middle("Ellipse: Ship");
      drag(from, { x: from.x - 100, y: from.y + 60 });
      expect(box("Ellipse: Ship")).toEqual(before);
    });
  });

  describe.runIf(scripted)("Whiteboard from its menu", () => {
    test("colors, moves, resizes and removes what is selected", async () => {
      const { object, button, box, labels } = mount({ defaultSelection: ["plan"] });
      await userEvent.click(button("Actions"));
      await choose("Color");
      await choose("Pink");
      await expect.poll(() => object("Rectangle: Plan").dataset["color"]).toBe("pink");
      const [x, y, width, height] = box("Rectangle: Plan");
      await userEvent.click(button("Actions"));
      await choose("Move");
      await choose("Right");
      await expect.poll(() => box("Rectangle: Plan")).toEqual([x! + 40, y, width, height]);
      await userEvent.keyboard("{Escape}{Escape}");
      await expect.poll(() => menuItem("Move")).toBeUndefined();
      await userEvent.click(button("Actions"));
      await choose("Size");
      await choose("Taller");
      await expect.poll(() => box("Rectangle: Plan")[3]).toBe(height! + 40);
      await userEvent.keyboard("{Escape}{Escape}");
      await expect.poll(() => menuItem("Move")).toBeUndefined();
      await userEvent.click(button("Actions"));
      await choose("Remove");
      await expect.poll(labels).toHaveLength(6);
    });

    test("letters typed in it stay in it", async () => {
      const { button, labels } = mount({ defaultSelection: ["plan"] });
      await userEvent.click(button("Actions"));
      await expect.poll(() => menuItem("Edit text")).toBeDefined();
      await userEvent.keyboard("n");
      expect(menuItem("Edit text")).toBeDefined();
      expect(labels()).toHaveLength(7);
    });

    test("opens on an object with a right click", async () => {
      const { object, selected } = mount();
      await userEvent.click(object("Diamond: Ready?"), { button: "right" });
      await expect.poll(() => menuItem("Edit text")).toBeDefined();
      expect(selected()).toEqual(["ready"]);
      await choose("Edit text");
      await expect.poll(focused).toBe("Diamond text");
    });
  });

  describe.runIf(renderGiven)("Whiteboard while others change it", () => {
    test.each(["the object", "its text field", "its handle"])(
      "focus on %s goes to the nearest object when it is removed",
      async (part) => {
        const { object, button, set } = mountGiven();
        object("Rectangle: Plan").focus();
        await userEvent.keyboard(" ");
        if (part === "its text field") {
          await userEvent.keyboard("{Enter}");
          await expect.poll(focused).toBe("Rectangle text");
        }
        if (part === "its handle") {
          await expect.poll(() => button("Resize with the arrow keys")).not.toBeNull();
          button("Resize with the arrow keys").focus();
        }
        set(without("plan"));
        await expect.poll(focused).toBe("Text: Next release");
        set(launchBoard);
        await expect.poll(() => object("Rectangle: Plan")).toBeDefined();
        expect(focused()).toBe("Text: Next release");
      },
    );

    test("text that nobody touched keeps what someone else wrote", async () => {
      const { object, labels, set } = mountGiven();
      object("Rectangle: Plan").focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(focused).toBe("Rectangle text");
      set({
        ...launchBoard,
        objects: launchBoard.objects.map((item) =>
          item.id === "plan" ? { ...item, text: "New plan" } : item,
        ),
      });
      await userEvent.keyboard("{Escape}");
      await expect.poll(focused).toBe("Rectangle: New plan");
      expect(labels()).toContain("Rectangle: New plan");
    });
  });

  describe.runIf(scripted)("Whiteboard with many objects", () => {
    const row: WhiteboardContent<WhiteboardItem> = {
      version: 1,
      objects: Array.from({ length: 60 }, (_, index) => ({
        id: `${index}`,
        kind: "note",
        order: `a${String(index).padStart(2, "0")}V`,
        x: index * 200,
        y: 0,
        width: 160,
        height: 160,
        text: `${index}`,
      })),
    };

    test("draws those in view, and End reaches the last", async () => {
      const { objects, object } = mount({ defaultBoard: row });
      expect(objects().length).toBeLessThan(30);
      expect(objects()[0]!.ariaSetSize).toBe("60");
      object("Note: 0").focus();
      await userEvent.keyboard("{End}");
      await expect.poll(focused).toBe("Note: 59");
      expect(objects().length).toBeLessThan(30);
    });
  });
}
