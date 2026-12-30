import "@culmen/tokens/theme.css";
import { changedBy, type ComponentSpec } from "@culmen/core";
import type {
  WhiteboardContent,
  WhiteboardCustomKind,
  WhiteboardImage,
  WhiteboardItem,
  WhiteboardPerson,
  WhiteboardPoint,
  WhiteboardStroke,
  WhiteboardTool,
} from "@culmen/core/engines/whiteboard";
import type {
  WhiteboardChangeDetails,
  WhiteboardView,
} from "@culmen/core/engines/whiteboard-primitive";
import spec from "@culmen/core/specs/whiteboard";
import axe from "axe-core";
import { afterEach, beforeAll, describe, expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import {
  boardPeople,
  crowdedBoard,
  drawnBoard,
  launchBoard,
  photoBoard,
  resolvePhoto,
  signUpBoard,
  taskBoard,
  taskKind,
} from "./samples/whiteboard.ts";
import { clipboardEvent } from "./clipboard.ts";
import { renderMarkup, structure, type Structure } from "./markup.ts";

export interface WhiteboardContract {
  class?: string;
  readOnly?: boolean;
  kinds?: readonly WhiteboardCustomKind[];
  defaultBoard?: WhiteboardContent<WhiteboardItem>;
  defaultSelection?: readonly string[];
  defaultView?: WhiteboardView;
  defaultTool?: WhiteboardTool;
  resolveImage?: (src: string) => string | null;
  uploadImage?: (file: File) => Promise<string>;
  people?: readonly WhiteboardPerson[];
  onPointerChange?: (pointer: WhiteboardPoint | null) => void;
  onBoardChange?: (
    board: WhiteboardContent<WhiteboardItem>,
    details: WhiteboardChangeDetails,
  ) => void;
}

export type RenderGiven = (
  board: WhiteboardContent<WhiteboardItem>,
  container: HTMLElement,
  props?: WhiteboardContract,
) => {
  set: (
    board: WhiteboardContent<WhiteboardItem>,
    more?: Pick<WhiteboardContract, "resolveImage" | "people">,
  ) => void;
  dispose: () => void;
};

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

const send = (type: "copy" | "cut" | "paste", clipboardData = new DataTransfer()) => {
  document.activeElement!.dispatchEvent(clipboardEvent(type, clipboardData));
  return clipboardData;
};

const count = (labels: string[] | (string | null)[], label: string) =>
  labels.filter((entry) => entry === label).length;

const watch = () => vi.fn<NonNullable<WhiteboardContract["onBoardChange"]>>();

const menuItem = (label: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
    (entry) => entry.textContent === label,
  );

const choose = async (label: string) => {
  await expect.poll(() => menuItem(label)).toBeDefined();
  await userEvent.click(menuItem(label)!);
};

const nameOf = (el: Element) =>
  el.getAttribute("aria-label") ??
  el.querySelector(".culmen-whiteboard__name")?.textContent ??
  el.textContent;

const focused = () => nameOf(document.activeElement!);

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
      pointerId: 4321,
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

const positionIn = (target: Element, { x, y }: Spot): Spot => {
  const box = target.getBoundingClientRect();
  return { x: x - box.x, y: y - box.y };
};

const strokesIn = (board: WhiteboardContent<WhiteboardItem>) =>
  board.objects.filter((object): object is WhiteboardStroke => object.kind === "stroke");

const redPixel = (name: string, width = 60, height = 30) =>
  new File(
    [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><path fill="red" d="M0 0h${width}v${height}H0z"/></svg>`,
    ],
    name,
    { type: "image/svg+xml" },
  );

const filled = (...files: File[]) => {
  const data = new DataTransfer();
  for (const file of files) data.items.add(file);
  return data;
};

const dropFiles = (at: Spot, ...files: File[]) => {
  const target = document.elementFromPoint(at.x, at.y)!;
  const given = { bubbles: true, cancelable: true, dataTransfer: filled(...files) };
  const over = new DragEvent("dragover", { ...given, clientX: at.x, clientY: at.y });
  target.dispatchEvent(over);
  target.dispatchEvent(new DragEvent("drop", { ...given, clientX: at.x, clientY: at.y }));
  return over.defaultPrevented;
};

const without = (id: string): WhiteboardContent<WhiteboardItem> => ({
  ...launchBoard,
  objects: launchBoard.objects.filter((object) => object.id !== id),
});

const packed = (...objects: WhiteboardItem[]): WhiteboardContract => ({
  defaultBoard: {
    version: 1,
    objects: [
      ...objects,
      ...Array.from({ length: 420 }, (_, index) => ({
        id: `small ${index}`,
        kind: "note" as const,
        order: "a0",
        x: 560 + (index % 14) * 8,
        y: 40 + Math.floor(index / 14) * 8,
        width: 6,
        height: 6,
      })),
    ],
  },
  defaultView: { x: 0, y: 0, zoom: 1 },
});

const colorAt = (canvas: HTMLCanvasElement, { x, y }: Spot) => {
  const box = canvas.getBoundingClientRect();
  const across = ((x - box.x) * canvas.width) / box.width;
  const down = ((y - box.y) * canvas.height) / box.height;
  return [...canvas.getContext("2d")!.getImageData(across, down, 1, 1).data];
};

const lineOf = (root: Element, id: string) =>
  root.querySelector<SVGPathElement>(`[data-object="${id}"] .culmen-whiteboard__line`)!;
const endsOf = (root: Element, id: string) => {
  const line = lineOf(root, id);
  const frame = line.ownerSVGElement!.getBoundingClientRect();
  const [body] = line.getAttribute("d")!.slice(1).split("M");
  const numbers = body!.match(/-?[\d.]+/g)!.map(Number);
  const [x1, y1] = numbers as [number, number];
  const [x2, y2] = numbers.slice(-2) as [number, number];
  return [x1 + frame.x, y1 + frame.y, x2 + frame.x, y2 + frame.y].map(Math.round);
};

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
    const object = (label: string) => objects().find((entry) => nameOf(entry) === label)!;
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
    const labels = () => objects().map(nameOf);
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

  const mountGiven = (more: WhiteboardContract = {}) => {
    let set: (board: WhiteboardContent<WhiteboardItem>) => void;
    const mounted = mount({}, (host) => {
      const given = renderGiven!(launchBoard, host, more);
      ({ set } = given);
      return given.dispose;
    });
    return { ...mounted, set: set! };
  };

  const mountPen = (more: WhiteboardContract = {}) => {
    const onBoardChange = watch();
    const mounted = mount({
      onBoardChange,
      defaultTool: "pen",
      defaultView: { x: 0, y: 0, zoom: 1 },
      ...more,
    });
    const strokes = () =>
      strokesIn(onBoardChange.mock.lastCall?.[0] ?? { version: 1, objects: [] });
    const draft = () =>
      mounted.root.querySelector(".culmen-whiteboard__new-stroke")!.getAttribute("d");
    return { ...mounted, onBoardChange, strokes, draft };
  };

  const mountPhotos = (more: WhiteboardContract = {}, draw?: (host: HTMLElement) => () => void) => {
    const onBoardChange = watch();
    const uploadImage = vi.fn((file: File) => Promise.resolve(URL.createObjectURL(file)));
    const mounted = mount(
      {
        onBoardChange,
        uploadImage,
        defaultBoard: photoBoard,
        defaultView: { x: 0, y: 0, zoom: 1 },
        resolveImage: resolvePhoto,
        ...more,
      },
      draw,
    );
    const images = () =>
      (onBoardChange.mock.lastCall?.[0] ?? photoBoard).objects.filter(
        (object): object is WhiteboardImage => object.kind === "image",
      );
    const shownImage = (id: string) =>
      mounted.root.querySelector<HTMLImageElement>(`[data-object="${id}"] img`);
    return { ...mounted, onBoardChange, uploadImage, images, drop: dropFiles, shownImage };
  };

  const mountPeople = (more: WhiteboardContract = {}, draw?: (host: HTMLElement) => () => void) => {
    const mounted = mount(
      { defaultView: { x: 0, y: 0, zoom: 1 }, people: boardPeople, ...more },
      draw,
    );
    const tags = () => [
      ...mounted.root.querySelectorAll<HTMLElement>(".culmen-whiteboard__person"),
    ];
    const tag = (name: string) => tags().find((entry) => entry.textContent.trim() === name)!;
    const outline = (index: number) =>
      mounted.root.querySelectorAll<SVGPathElement>(".culmen-whiteboard__outline")[index]!;
    const placeOf = (name: string) => {
      const arrow = tag(name).querySelector("svg")!.getBoundingClientRect();
      const frame = mounted.root.querySelector(".culmen-whiteboard__surface")!;
      const { x, y } = frame.getBoundingClientRect();
      return [arrow.x - x, arrow.y - y].map(Math.round);
    };
    return { ...mounted, tags, tag, outline, placeOf };
  };

  const mountSignUp = (props: WhiteboardContract = {}) =>
    mount({ defaultBoard: signUpBoard, ...props });

  const mountTasks = (props: WhiteboardContract = {}) => {
    const onOpen = vi.fn<NonNullable<WhiteboardCustomKind["onOpen"]>>();
    return {
      ...mount({ defaultBoard: taskBoard, kinds: [{ ...taskKind, onOpen }], ...props }),
      onOpen,
    };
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

  describe.runIf(scripted)("Whiteboard connectors", () => {
    test("say what they join, and run from edge to edge", () => {
      const { root, box, labels } = mountSignUp();
      expect(labels()).toContain("Connector from Visit to Known?");
      expect(labels()).toContain("Connector from Known? to Home: Yes");
      const [visitX, visitY, width, height] = box("Ellipse: Visit") as number[];
      const [knownX] = box("Diamond: Known?") as number[];
      const middle = visitY! + height! / 2;
      expect(endsOf(root, "visit-known")).toEqual([visitX! + width!, middle, knownX, middle]);
    });

    test("are selected by a press on their line, also when it is level", async () => {
      const { root, at, middle, selected } = mountSignUp();
      const origin = at(0, 0);
      const { x, y } = middle("Connector from Visit to Known?");
      await userEvent.click(root.querySelector(".culmen-whiteboard__surface")!, {
        position: { x: x - origin.x, y: y - origin.y },
      });
      await expect.poll(selected).toEqual(["visit-known"]);
    });

    test("follow an object while it is dragged and after", async () => {
      const { root, box, middle } = mountSignUp();
      const from = middle("Rectangle: Home");
      const target = document.elementFromPoint(from.x, from.y)!;
      const to = { x: from.x + 40, y: from.y + 90 };
      const away = () => {
        const [x, y, , height] = box("Rectangle: Home") as number[];
        const [endX, endY] = endsOf(root, "known-home").slice(2) as number[];
        return [x! - endX!, y! + height! / 2 - endY!];
      };
      const [startX] = box("Rectangle: Home") as number[];
      const moved = () => box("Rectangle: Home")[0]! - startX!;
      press("pointerdown", target, from);
      press("pointermove", target, { x: from.x + 20, y: from.y + 45 }, { altKey: true });
      press("pointermove", target, to, { altKey: true });
      await expect.poll(moved).toBe(40);
      expect(away()).toEqual([0, 0]);
      press("pointerup", target, to);
      await expect.poll(() => root.querySelector("[data-dragging]")).toBeNull();
      expect(moved()).toBe(40);
      expect(away()).toEqual([0, 0]);
    });

    test("a drag with the tool joins two objects", async () => {
      const onBoardChange = vi.fn();
      const { button, middle, labels, selected } = mount({ onBoardChange });
      await userEvent.click(button("Connector"));
      drag(middle("Rectangle: Plan"), middle("Ellipse: Ship"));
      await expect.poll(labels).toContain("Connector from Plan to Ship");
      const made = onBoardChange.mock.lastCall![0].objects.at(-1);
      expect(made).toMatchObject({
        kind: "connector",
        from: { object: "plan" },
        to: { object: "ship" },
      });
      expect(selected()).toEqual([made.id]);
      expect(button("Select").getAttribute("aria-pressed")).toBe("true");
      await expect.poll(focused).toBe("Connector from Plan to Ship");
      await expect.poll(heard).toContain("Added Connector from Plan to Ship.");
    });

    test("a drag that ends on the board leaves a loose end, which moves with the connector", async () => {
      const { button, middle, at, labels, root } = mount();
      await userEvent.click(button("Connector"));
      drag(middle("Rectangle: Plan"), at(620, 400));
      await expect.poll(labels).toContain("Connector from Plan to nothing");
      const id = root.querySelector<HTMLElement>('[data-kind="connector"]')!.dataset["object"]!;
      const before = endsOf(root, id);
      await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
      await expect.poll(() => endsOf(root, id)[3]).toBe(before[3]! + 8);
    });

    test("C joins the selected objects, and undo takes it back", async () => {
      const { object, labels } = mount({ defaultSelection: ["plan", "docs"] });
      object("Rectangle: Plan").focus();
      await userEvent.keyboard("c");
      await expect.poll(focused).toBe("Connector from Plan to Docs were ready first");
      await userEvent.keyboard("{Control>}z{/Control}");
      await expect.poll(labels).toHaveLength(7);
    });

    test("an end goes to another object with the arrow keys, and off it with Alt", async () => {
      const { button, labels } = mountSignUp({ defaultSelection: ["known-home"] });
      const end = button("Move the end with the arrow keys");
      end.focus();
      await userEvent.keyboard("{ArrowDown}");
      await expect.poll(labels).toContain("Connector from Known? to Sign up: Yes");
      expect(document.activeElement).toBe(end);
      await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
      await expect.poll(labels).toContain("Connector from Known? to nothing: Yes");
    });

    test("an end is dragged to another object", async () => {
      const { button, labels, middle } = mountSignUp({ defaultSelection: ["known-home"] });
      const { x, y, width, height } = button(
        "Move the end with the arrow keys",
      ).getBoundingClientRect();
      drag({ x: x + width / 2, y: y + height / 2 }, middle("Note: Ask for the email only"));
      await expect.poll(labels).toContain("Connector from Known? to Ask for the email only: Yes");
    });

    test("go into a frame and out of it with the objects they join", async () => {
      const onBoardChange = vi.fn();
      const shape = { kind: "shape", form: "rectangle", y: 0, width: 100, height: 60 } as const;
      const { object } = mount({
        onBoardChange,
        defaultSelection: ["a", "b", "line"],
        defaultBoard: {
          version: 1,
          objects: [
            { ...shape, id: "a", order: "a0", x: 0, text: "A" },
            { ...shape, id: "b", order: "a1", x: 200, text: "B" },
            {
              id: "line",
              kind: "connector",
              order: "a2",
              from: { object: "a", x: 0, y: 0 },
              to: { object: "b", x: 0, y: 0 },
            },
            { id: "frame", kind: "frame", order: "a3", x: -20, y: 150, width: 360, height: 200 },
          ],
        },
      });
      const parents = () =>
        onBoardChange.mock
          .lastCall![0].objects.slice(0, 3)
          .map(({ parent }: WhiteboardItem) => parent);
      object("Rectangle: A").focus();
      await userEvent.keyboard("{Alt>}{Shift>}{ArrowDown>5/}{/Shift}{/Alt}");
      await expect.poll(parents).toEqual(["frame", "frame", "frame"]);
      await userEvent.keyboard("{Alt>}{Shift>}{ArrowUp>5/}{/Shift}{/Alt}");
      await expect.poll(parents).toEqual([undefined, undefined, undefined]);
    });

    test("a connector that joins nothing follows an end while it is dragged", async () => {
      const { root, button, object } = mount({ defaultBoard: { version: 1, objects: [] } });
      button("Select").focus();
      await userEvent.keyboard("c");
      await expect.poll(focused).toBe("Connector from nothing to nothing");
      const id = object("Connector from nothing to nothing").dataset["object"]!;
      const before = endsOf(root, id);
      const { x, y, width, height } = button(
        "Move the end with the arrow keys",
      ).getBoundingClientRect();
      const from = { x: x + width / 2, y: y + height / 2 };
      const target = document.elementFromPoint(from.x, from.y)!;
      press("pointerdown", target, from);
      press("pointermove", target, { x: from.x + 20, y: from.y });
      press("pointermove", target, { x: from.x + 40, y: from.y });
      await expect.poll(() => endsOf(root, id)[2]! - before[2]!).toBe(40);
      press("pointerup", target, { x: from.x + 40, y: from.y });
    });

    test("are drawn when a drag brings the objects they join into view", async () => {
      const shape = { kind: "shape", form: "rectangle", y: 100, width: 100, height: 60 } as const;
      const { middle, labels } = mount({
        defaultView: { x: 0, y: 0, zoom: 1 },
        defaultSelection: ["a", "b", "c"],
        defaultBoard: {
          version: 1,
          objects: [
            { ...shape, id: "a", order: "a0", x: -1000, text: "A" },
            { ...shape, id: "b", order: "a1", x: -850, text: "B" },
            { ...shape, id: "c", order: "a2", x: 100, text: "C" },
            {
              id: "line",
              kind: "connector",
              order: "a3",
              from: { object: "a", x: 0, y: 0 },
              to: { object: "b", x: 0, y: 0 },
            },
          ],
        },
      });
      expect(labels()).toEqual(["Rectangle: C"]);
      const from = middle("Rectangle: C");
      const target = document.elementFromPoint(from.x, from.y)!;
      const to = { x: from.x + 750, y: from.y };
      press("pointerdown", target, from);
      press("pointermove", target, { x: from.x + 300, y: from.y });
      press("pointermove", target, to);
      await expect.poll(labels).toContain("Connector from A to B");
      press("pointerup", target, to);
    });

    test("are drawn when a drag brings one of two objects into view", async () => {
      const shape = { kind: "shape", form: "rectangle", y: 100, height: 60 } as const;
      const { middle, labels } = mount({
        defaultView: { x: 100, y: 0, zoom: 1 },
        defaultSelection: ["a", "c"],
        defaultBoard: {
          version: 1,
          objects: [
            { ...shape, id: "a", order: "a0", x: -900, width: 400, text: "A" },
            { ...shape, id: "b", order: "a1", x: -1800, width: 100, text: "B" },
            { ...shape, id: "c", order: "a2", x: 0, width: 100, text: "C" },
            {
              id: "line",
              kind: "connector",
              order: "a3",
              from: { object: "a", x: 0, y: 0 },
              to: { object: "b", x: 0, y: 0 },
            },
          ],
        },
      });
      expect(labels()).toEqual(["Rectangle: A", "Rectangle: C"]);
      const from = middle("Rectangle: C");
      const target = document.elementFromPoint(from.x, from.y)!;
      const to = { x: from.x + 700, y: from.y };
      press("pointerdown", target, from);
      press("pointermove", target, { x: from.x + 300, y: from.y });
      press("pointermove", target, to);
      await expect.poll(labels).toContain("Connector from A to B");
      press("pointerup", target, to);
    });

    test("keep an end on its object when the selection is resized", async () => {
      const onBoardChange = vi.fn<NonNullable<WhiteboardContract["onBoardChange"]>>();
      const { root, button } = mountSignUp({
        onBoardChange,
        defaultSelection: ["home", "known-home"],
      });
      const start = () => endsOf(root, "known-home").slice(0, 2);
      const before = start();
      const { x, y, width, height } = button("Resize with the arrow keys").getBoundingClientRect();
      const from = { x: x + width / 2, y: y + height / 2 };
      const target = document.elementFromPoint(from.x, from.y)!;
      const to = { x: from.x + 80, y: from.y + 40 };
      press("pointerdown", target, from);
      press("pointermove", target, { x: from.x + 40, y: from.y + 20 }, { altKey: true });
      press("pointermove", target, to, { altKey: true });
      await expect.poll(() => root.querySelector("[data-dragging]")).not.toBeNull();
      expect(start()).toEqual(before);
      press("pointerup", target, to, { altKey: true });
      await expect.poll(() => onBoardChange.mock.calls.length).toBe(1);
      expect(onBoardChange.mock.lastCall![1].change.objects.map(({ id }) => id)).toEqual(["home"]);
    });

    test("can be moved from the menu when what they join is not on the board", async () => {
      const { button } = mount({
        defaultSelection: ["line"],
        defaultBoard: {
          version: 1,
          objects: [
            {
              id: "line",
              kind: "connector",
              order: "a0",
              from: { object: "gone", x: 100, y: 100 },
              to: { object: "lost", x: 300, y: 200 },
            },
          ],
        },
      });
      await userEvent.click(button("Actions"));
      await expect.poll(() => menuItem("Move")).toBeDefined();
    });

    test("stay when what they join is removed", async () => {
      const { object, labels } = mountSignUp();
      object("Rectangle: Home").focus();
      await userEvent.keyboard("{Delete}");
      await expect.poll(labels).toContain("Connector from Known? to nothing: Yes");
    });

    test("text is written on them, and the menu changes their line and arrows", async () => {
      const { root, object, button, labels } = mountSignUp();
      object("Connector from Visit to Known?").focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(focused).toBe("Connector text");
      await userEvent.keyboard("Opens{Escape}");
      await expect.poll(labels).toContain("Connector from Visit to Known?: Opens");
      await expect.poll(focused).toBe("Connector from Visit to Known?: Opens");
      const heads = () => lineOf(root, "visit-known").getAttribute("d")!.split("M").length - 2;
      expect(heads()).toBe(1);
      await userEvent.click(button("Actions"));
      await userEvent.click(await vi.waitUntil(() => menuItem("Arrows")));
      await userEvent.click(await vi.waitUntil(() => menuItem("At both ends")));
      await expect.poll(heads).toBe(2);
    });
  });

  describe.runIf(scripted)("Whiteboard with objects of the app", () => {
    const limits = "Task: Limit the number of tries, Doing, Bo";

    test.each(["light", "dark"])("pass axe in %s mode", async (mode) => {
      document.body.dataset.mode = mode;
      mountTasks();
      expect(await violated()).toEqual([]);
    });

    test("say what their drawing shows, and keep the text of an unknown kind", () => {
      const { object, labels } = mountTasks();
      expect(object(limits).querySelector("[inert]")!.textContent).toContain("Doing");
      expect(labels()).toContain("Object: Which text should it say?");
      expect(object("Object: Which text should it say?").textContent).toBe(
        "Which text should it say?",
      );
    });

    test("their tool adds one, and opens it once it has focus", async () => {
      const { button, labels, onOpen } = mountTasks();
      const focusedAtOpen: (string | null)[] = [];
      onOpen.mockImplementation(() => focusedAtOpen.push(focused()));
      button("Task").focus();
      await userEvent.keyboard("{Enter}");
      const added = "Task: New task, To do, Nobody";
      await expect.poll(() => focusedAtOpen).toEqual([added]);
      expect(labels()).toContain(added);
      expect(onOpen.mock.lastCall![0]).toMatchObject({ type: "task", text: "New task" });
    });

    test.runIf(renderGiven).each([
      ["at once", false, 1],
      ["late, while the person went elsewhere", true, 0],
    ])("adding one with an app that stores %s", async (_when, isLate, opened) => {
      const onOpen = vi.fn<NonNullable<WhiteboardCustomKind["onOpen"]>>();
      const late: WhiteboardContent<WhiteboardItem>[] = [];
      let set: (board: WhiteboardContent<WhiteboardItem>) => void;
      const { object, button, labels } = mount({}, (host) => {
        const given = renderGiven!(taskBoard, host, {
          kinds: [{ ...taskKind, onOpen }],
          onBoardChange: (board) => {
            if (isLate) late.push(board);
            else set(board);
          },
        });
        ({ set } = given);
        return given.dispose;
      });
      button("Task").focus();
      await userEvent.keyboard("{Enter}");
      if (isLate) {
        await expect.poll(() => late).not.toHaveLength(0);
        object(limits).focus();
        for (const board of late) set!(board);
      }
      const added = "Task: New task, To do, Nobody";
      await expect.poll(labels).toContain(added);
      await expect.poll(focused).toBe(opened ? added : limits);
      expect(onOpen).toHaveBeenCalledTimes(opened);
    });

    test("Enter opens one, and undo takes back what the app then changed", async () => {
      const { object, labels, onOpen } = mountTasks();
      object(limits).focus();
      await userEvent.keyboard("{Enter}");
      const [item, change] = onOpen.mock.lastCall!;
      expect(item.id).toBe("limits");
      expect(change({ data: { owner: "Bo", status: "Done" } })).toBe(true);
      await expect.poll(labels).toContain("Task: Limit the number of tries, Done, Bo");
      await userEvent.keyboard("{Control>}z{/Control}");
      await expect.poll(labels).toContain(limits);
    });

    test("a board to read opens one, and refuses the change", async () => {
      const { object, onOpen } = mountTasks({ readOnly: true });
      await userEvent.dblClick(object(limits));
      expect(onOpen.mock.lastCall![1]({ text: "Other" })).toBe(false);
    });

    test("the menu opens one, and offers neither text nor color", async () => {
      const { button, onOpen } = mountTasks({ defaultSelection: ["limits"] });
      await userEvent.click(button("Actions"));
      await expect.poll(() => menuItem("Open")).toBeDefined();
      expect(menuItem("Edit text")).toBeUndefined();
      expect(menuItem("Color")).toBeUndefined();
      await choose("Open");
      await expect.poll(() => onOpen.mock.lastCall?.[0].id).toBe("limits");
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

    test("text that two people edit in different places keeps both", async () => {
      const onBoardChange = watch();
      const { object, set } = mountGiven({ onBoardChange });
      object("Note: Docs were ready first").focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(focused).toBe("Note text");
      await userEvent.keyboard("{End}, really");
      set({
        ...launchBoard,
        objects: launchBoard.objects.map((item) =>
          item.id === "docs" ? { ...item, text: "Guides were ready first" } : item,
        ),
      });
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => onBoardChange.mock.calls.length).toBe(1);
      expect(onBoardChange.mock.lastCall![0].objects).toContainEqual(
        expect.objectContaining({ id: "docs", text: "Guides were ready first, really" }),
      );
    });

    test("an object grows to fit what two people wrote together", async () => {
      const onBoardChange = watch();
      const { object, set } = mountGiven({ onBoardChange });
      object("Text: Next release").focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(focused).toBe("Text text");
      await userEvent.keyboard("{End}!");
      set({
        ...launchBoard,
        objects: launchBoard.objects.map((item) =>
          item.id === "title" ? { ...item, text: `${"word ".repeat(60)}Next release` } : item,
        ),
      });
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => onBoardChange.mock.calls.length).toBe(1);
      const title = onBoardChange.mock.lastCall![0].objects.find(({ id }) => id === "title");
      expect(title).toMatchObject({ text: expect.stringMatching(/^word .*release!$/) });
      expect((title as { height: number }).height).toBeGreaterThan(200);
    });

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

  describe.runIf(scripted)("Whiteboard copies", () => {
    const plan = "Rectangle: Plan";
    test("copies and pastes with the keys, beside the first, and undo takes it back", async () => {
      const onBoardChange = watch();
      const { object, labels, selected, box } = mount({ onBoardChange });
      const [x, y] = box(plan);
      object(plan).focus();
      const data = send("copy");
      expect(data.getData("text/plain")).toBe("Plan");
      await expect.poll(heard).toContain("Copied Rectangle: Plan");
      send("paste", data);
      await expect.poll(() => count(labels(), plan)).toBe(2);
      expect(onBoardChange.mock.lastCall![0].objects.at(-1)).toMatchObject({
        text: "Plan",
        x: 520,
        y: 80,
      });
      expect(onBoardChange.mock.lastCall![1].reason).toBe("paste");
      expect(selected()).toHaveLength(1);
      expect(selected()).not.toEqual(["plan"]);
      await expect.poll(focused).toBe(plan);
      send("paste", data);
      await expect.poll(() => count(labels(), plan)).toBe(3);
      expect(onBoardChange.mock.lastCall![0].objects.at(-1)).toMatchObject({ x: 544, y: 104 });
      await userEvent.keyboard("{Control>}zz{/Control}");
      await expect.poll(() => count(labels(), plan)).toBe(1);
      expect(box(plan).slice(0, 2)).toEqual([x, y]);
    });

    test("cuts a frame with what is in it, and pastes both where they were", async () => {
      const onBoardChange = watch();
      const { object, labels } = mount({ onBoardChange });
      object("Frame: What went well").focus();
      const data = send("cut");
      await expect.poll(() => labels().length).toBe(4);
      document.querySelector<HTMLElement>("[data-object]")!.focus();
      send("paste", data);
      await expect.poll(() => labels().length).toBe(7);
      const { objects } = onBoardChange.mock.lastCall![0];
      const frame = objects.find(({ kind }) => kind === "frame")!;
      expect(frame).toMatchObject({ x: 0, y: 0 });
      expect(objects.filter(({ parent }) => parent === frame.id)).toHaveLength(2);
    });

    test("pastes text from elsewhere as a note, and leaves a text field alone", async () => {
      const { object, labels } = mount();
      const data = new DataTransfer();
      data.setData("text/plain", " Call Ana ");
      object(plan).focus();
      send("paste", data);
      await expect.poll(focused).toBe("Note: Call Ana");
      const before = labels().length;
      await userEvent.keyboard("{Enter}");
      await expect.poll(focused).toBe("Note text");
      send("paste", data);
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => labels().length).toBe(before);
    });

    test("pastes after a press on the empty board, and not after one elsewhere", async () => {
      const { root, at, labels } = mount();
      const data = new DataTransfer();
      data.setData("text/plain", "Call Ana");
      const { x, y } = at(500, 450);
      const surface = root.querySelector(".culmen-whiteboard__surface")!;
      press("pointerdown", surface, { x, y });
      press("pointerup", surface, { x, y });
      send("paste", data);
      await expect.poll(labels).toContain("Note: Call Ana");
      (document.activeElement as HTMLElement).blur();
      press("pointerdown", document.body, { x: 0, y: 0 });
      send("paste", data);
      expect(count(labels(), "Note: Call Ana")).toBe(1);
    });

    test("cuts everything and pastes it again, and copies after an undo", async () => {
      const { object, labels } = mount();
      object(plan).focus();
      await userEvent.keyboard("{Control>}dz{/Control}");
      await expect.poll(() => count(labels(), plan)).toBe(1);
      expect(send("copy").getData("text/plain")).toBe("Plan");
      await userEvent.keyboard("{Control>}a{/Control}");
      const data = send("cut");
      await expect.poll(() => labels().length).toBe(0);
      send("paste", data);
      await expect.poll(() => labels().length).toBe(launchBoard.objects.length);
    });

    test("a board that is read only gives a copy and takes none", async () => {
      const { object, labels } = mount({ readOnly: true });
      object(plan).focus();
      const data = send("cut");
      expect(data.getData("text/plain")).toBe("Plan");
      send("paste", data);
      await userEvent.keyboard("{Control>}d{/Control}");
      expect(labels()).toHaveLength(launchBoard.objects.length);
    });

    test("duplicates from the keyboard and from the menu", async () => {
      const { object, button, labels } = mount();
      object(plan).focus();
      await userEvent.keyboard("{Control>}d{/Control}");
      await expect.poll(() => count(labels(), plan)).toBe(2);
      await userEvent.click(button("Actions"));
      await choose("Duplicate");
      await expect.poll(() => count(labels(), plan)).toBe(3);
      await expect.poll(focused).toBe(plan);
    });
  });

  describe.runIf(scripted)("Whiteboard groups", () => {
    const grouped: WhiteboardContent<WhiteboardItem> = {
      version: 1,
      objects: launchBoard.objects.map((item) =>
        ["plan", "ready", "ship"].includes(item.id) ? { ...item, group: "g" } : item,
      ),
    };
    const members = ["plan", "ready", "ship"];
    const plan = "Rectangle: Plan, in a group of 3";

    test("a press selects the whole group, and a second double press reaches the text", async () => {
      const { object, selected } = mount({ defaultBoard: grouped });
      await userEvent.click(object(plan));
      await expect.poll(selected).toEqual(members);
      await expect.poll(heard).toContain("3 objects selected");
      await userEvent.dblClick(object(plan));
      await expect.poll(selected).toEqual(["plan"]);
      await expect.poll(heard).toContain("selected alone");
      await userEvent.dblClick(object(plan));
      await expect.poll(focused).toBe("Rectangle text");
      await userEvent.keyboard("{Escape}");
      await expect.poll(focused).toBe(plan);
      await userEvent.keyboard("{Escape}");
      await expect.poll(selected).toEqual(members);
      await userEvent.keyboard("{Escape}");
      await expect.poll(selected).toEqual([]);
    });

    test("Space, Enter and Alt with an arrow key work on the group", async () => {
      const onBoardChange = watch();
      const { object, selected } = mount({ defaultBoard: grouped, onBoardChange });
      const changed = () =>
        onBoardChange.mock.lastCall?.[1].change.objects.map(({ id }) => id).toSorted();
      object(plan).focus();
      await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
      await expect.poll(changed).toEqual(members);
      await userEvent.keyboard(" ");
      await expect.poll(selected).toEqual(members);
      await userEvent.keyboard(" ");
      await expect.poll(selected).toEqual([]);
      await userEvent.keyboard("{Enter}");
      await expect.poll(selected).toEqual(["plan"]);
      await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
      await expect.poll(changed).toEqual(["plan"]);
      await userEvent.keyboard("{Escape}{Delete}");
      await expect.poll(changed).toEqual(members);
    });

    test("groups and ungroups from the keyboard and the menu", async () => {
      const { object, labels, button } = mount({ defaultSelection: ["plan", "ready"] });
      object("Rectangle: Plan").focus();
      await userEvent.keyboard("{Control>}g{/Control}");
      await expect.poll(labels).toContain("Diamond: Ready?, in a group of 2");
      await expect.poll(heard).toContain("Grouped 2 objects");
      await userEvent.click(button("Actions"));
      await expect.poll(() => menuItem("Ungroup")).toBeDefined();
      expect(menuItem("Group")).toBeUndefined();
      await choose("Ungroup");
      await expect.poll(labels).toContain("Diamond: Ready?");
    });

    test("a copy of a group is a group of its own", async () => {
      const onBoardChange = watch();
      const { object, selected } = mount({ defaultBoard: grouped, onBoardChange });
      object(plan).focus();
      await userEvent.keyboard("{Control>}d{/Control}");
      await expect.poll(() => selected().length).toBe(3);
      const groups = Map.groupBy(
        onBoardChange.mock.lastCall![0].objects,
        ({ group }) => group ?? "",
      );
      expect([...groups.values()].map(({ length }) => length).toSorted()).toEqual([3, 3, 4]);
    });

    test("a group closes when something else is selected, and part of one can be grouped", async () => {
      const { object, selected, button } = mount({ defaultBoard: grouped });
      await userEvent.dblClick(object(plan));
      await expect.poll(selected).toEqual(["plan"]);
      await userEvent.click(object("Diamond: Ready?, in a group of 3"), { modifiers: ["Shift"] });
      await expect.poll(() => selected().length).toBe(2);
      await userEvent.click(button("Actions"));
      await expect.poll(() => menuItem("Group")).toBeDefined();
      await userEvent.keyboard("{Escape}n");
      await expect.poll(focused).toBe("Note text");
      await userEvent.keyboard("New{Escape}");
      await expect.poll(focused).toBe("Note: New");
      await userEvent.click(object(plan));
      await expect.poll(selected).toEqual(members);
    });

    test("an object that does not touch the frame stays out of it", async () => {
      const onBoardChange = watch();
      const { object } = mount({
        defaultBoard: {
          ...launchBoard,
          objects: launchBoard.objects.map((item) =>
            ["beta", "docs", "plan"].includes(item.id) ? { ...item, group: "g" } : item,
          ),
        },
        onBoardChange,
      });
      object(plan).focus();
      await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
      await expect.poll(() => onBoardChange.mock.calls.length).toBe(1);
      const parents = onBoardChange.mock
        .lastCall![0].objects.filter(({ group }) => group === "g")
        .map(({ parent }) => parent);
      expect(parents).toEqual(["ideas", "ideas", undefined]);
    });

    test("a drag of one member moves all of them, into a frame together", async () => {
      const onBoardChange = watch();
      const { middle } = mount({ defaultBoard: grouped, onBoardChange });
      const from = middle(plan);
      drag(from, { x: from.x - 440, y: from.y }, { altKey: true });
      await expect.poll(() => onBoardChange.mock.calls.length).toBe(1);
      const moved = onBoardChange.mock.lastCall![0].objects.filter(({ group }) => group === "g");
      expect(moved.map(({ parent }) => parent)).toEqual(["ideas", "ideas", "ideas"]);
    });
  });

  describe.runIf(scripted)("Whiteboard with a crowd in view", () => {
    const zoom = 0.2;
    const mountCrowd = (props: WhiteboardContract = {}) => {
      const mounted = mount({
        defaultBoard: crowdedBoard(64),
        defaultView: { x: 80, y: 20, zoom },
        ...props,
      });
      const { root, at } = mounted;
      const picture = () => root.querySelectorAll<HTMLCanvasElement>("canvas");
      const on = (x: number, y: number) => {
        const place = at(80 + x * zoom, 20 + y * zoom);
        return { x: place.x + 1, y: place.y + 1 };
      };
      const click = (spot: Spot, more: { button?: "right"; clickCount?: number } = {}) => {
        const { x, y } = root.querySelector(".culmen-whiteboard__surface")!.getBoundingClientRect();
        return userEvent.click(root.querySelector(".culmen-whiteboard__surface")!, {
          position: { x: spot.x - x, y: spot.y - y },
          ...more,
        });
      };
      return { ...mounted, picture, on, click };
    };
    const plan = [560, 72] as const;

    test.each(["light", "dark"])("passes axe in %s mode", async (mode) => {
      document.body.dataset.mode = mode;
      const { picture } = mountCrowd({ defaultSelection: ["plan 0"] });
      await expect.poll(() => picture().length).toBe(2);
      expect(await violated()).toEqual([]);
    });

    test("paints the objects, and the arrow keys still reach each of them", async () => {
      const { picture, on, objects } = mountCrowd();
      await expect.poll(() => picture().length).toBe(2);
      await expect.poll(() => colorAt(picture()[0]!, on(...plan))[3]).toBe(255);
      expect(colorAt(picture()[0]!, on(470, 400))[3]).toBe(0);
      expect(objects()).toHaveLength(1);
      objects()[0]!.focus();
      await userEvent.keyboard("{End}");
      await expect.poll(focused).toBe("Object: Which text should it say?");
      await userEvent.keyboard("{Home}");
      await expect.poll(focused).toBe("Frame: What went well");
      await userEvent.keyboard("{ArrowRight}");
      await expect.poll(focused).not.toBe("Frame: What went well");
      expect(document.activeElement!.getAttribute("aria-setsize")).toBe(
        String(crowdedBoard(64).objects.length),
      );
    });

    test("a press selects what is painted there, and Enter writes in it", async () => {
      const { on, click, selected, labels } = mountCrowd();
      await click(on(...plan));
      await expect.poll(selected).toEqual(["plan 0"]);
      await expect.poll(focused).toBe("Rectangle: Plan");
      await userEvent.keyboard("{Enter}");
      await expect.poll(focused).toBe("Rectangle text");
      await userEvent.keyboard("New plan{Escape}");
      await expect.poll(focused).toBe("Rectangle: New plan");
      expect(labels()).toContain("Rectangle: New plan");
    });

    test("a drag moves an object, which leaves the picture meanwhile", async () => {
      const onBoardChange = vi.fn<NonNullable<WhiteboardContract["onBoardChange"]>>();
      const { root, on, picture } = mountCrowd({ onBoardChange });
      const surface = root.querySelector(".culmen-whiteboard__surface")!;
      const from = on(...plan);
      await expect.poll(() => colorAt(picture()[0]!, from)[3]).toBe(255);
      const to = { x: from.x + 4, y: from.y + 60 };
      press("pointerdown", surface, from);
      surface.dispatchEvent(
        new MouseEvent("mousedown", {
          clientX: from.x,
          clientY: from.y,
          bubbles: true,
          cancelable: true,
        }),
      );
      press("pointermove", surface, { x: from.x, y: from.y + 30 }, { altKey: true });
      press("pointermove", surface, to, { altKey: true });
      await expect.poll(() => colorAt(picture()[1]!, to)[3]).toBe(255);
      expect(colorAt(picture()[0]!, from)[3]).toBe(0);
      press("pointerup", surface, to, { altKey: true });
      await expect.poll(() => onBoardChange.mock.calls.length).toBe(1);
      expect(onBoardChange.mock.lastCall![1].change.objects.map(({ id }) => id)).toEqual([
        "plan 0",
      ]);
      await expect.poll(() => colorAt(picture()[0]!, to)[3]).toBe(255);
      await expect.poll(focused).toBe("Rectangle: Plan");
    });

    test("a drag with Shift selects what it touches, and Delete removes it", async () => {
      const onBoardChange = vi.fn<NonNullable<WhiteboardContract["onBoardChange"]>>();
      const { on } = mountCrowd({ onBoardChange });
      const removed = () =>
        onBoardChange.mock.lastCall?.[1].change.objects
          .filter(({ type }) => type === "removed")
          .map(({ id }) => id);
      drag(on(480, 60), on(880, 290), { shiftKey: true });
      await expect.poll(focused).toBe("Rectangle: Plan");
      await userEvent.keyboard("{Delete}");
      await expect.poll(removed).toEqual(["plan 0", "ready 0", "ship 0"]);
    });

    test("a right click opens the menu, and a change of theme is painted", async () => {
      const { on, click, picture, selected } = mountCrowd();
      document.body.dataset.mode = "light";
      await click(on(...plan), { button: "right" });
      await expect.poll(() => menuItem("Edit text")).toBeDefined();
      expect(selected()).toEqual(["plan 0"]);
      const color = () => colorAt(picture()[0]!, on(...plan)).join(" ");
      const before = color();
      document.body.dataset.mode = "dark";
      await expect.poll(color).not.toBe(before);
    });

    test("a press takes a curve, a label and a title where they are painted", async () => {
      const onBoardChange = vi.fn<NonNullable<WhiteboardContract["onBoardChange"]>>();
      const line = { kind: "connector", order: "a1", arrows: "none" } as const;
      const { root, at, click, picture, selected } = mountCrowd({
        ...packed(
          {
            id: "frame",
            kind: "frame",
            order: "a1",
            x: 100,
            y: 60,
            width: 300,
            height: 80,
            text: "Fr",
          },
          {
            ...line,
            id: "curve",
            line: "curved",
            from: { x: 100, y: 180 },
            to: { x: 500, y: 280 },
          },
          {
            ...line,
            id: "named",
            from: { x: 100, y: 330 },
            to: { x: 400, y: 330 },
            text: "In a day",
          },
        ),
        onBoardChange,
      });
      await expect.poll(() => picture().length).toBe(2);
      const surface = root.querySelector(".culmen-whiteboard__surface")!;
      press("pointerdown", surface, at(300, 48));
      press("pointermove", surface, at(300, 70));
      press("pointerup", surface, at(300, 70));
      expect(onBoardChange).not.toHaveBeenCalled();
      const up = 22;
      await click(at(219, 196 + up));
      await expect.poll(selected).toEqual(["curve"]);
      await click(at(300, 180 + up));
      await expect.poll(selected).toEqual([]);
      await click(at(240, 330 + up - 8));
      await expect.poll(selected).toEqual(["named"]);
      await click(at(106, 48 + up));
      await expect.poll(selected).toEqual(["frame"]);
    });

    test("a frame moves by its painted title, with its connectors", async () => {
      const onBoardChange = vi.fn<NonNullable<WhiteboardContract["onBoardChange"]>>();
      const { root, at, picture } = mountCrowd({
        ...packed(
          {
            id: "frame",
            kind: "frame",
            order: "a1",
            x: 100,
            y: 60,
            width: 200,
            height: 80,
            text: "Fr",
          },
          {
            id: "box",
            kind: "note",
            order: "a1",
            parent: "frame",
            x: 120,
            y: 80,
            width: 60,
            height: 40,
          },
          { id: "far", kind: "note", order: "a1", x: 120, y: 320, width: 60, height: 40 },
          {
            id: "line",
            kind: "connector",
            order: "a2",
            line: "straight",
            from: { object: "box", x: 150, y: 100 },
            to: { object: "far", x: 150, y: 340 },
          },
        ),
        onBoardChange,
      });
      const on = (index: number, x: number, y: number) =>
        colorAt(picture()[index]!, { x: at(x, y).x + 1, y: at(x, y).y + 1 })[3];
      await expect.poll(() => picture().length).toBe(2);
      await expect.poll(() => on(0, 150, 220)).toBeGreaterThan(0);
      const surface = root.querySelector(".culmen-whiteboard__surface")!;
      press("pointerdown", surface, at(108, 50));
      press("pointermove", surface, at(108, 60), { altKey: true });
      press("pointermove", surface, at(108, 90), { altKey: true });
      await expect.poll(() => on(1, 150, 240)).toBeGreaterThan(0);
      expect(on(0, 150, 220)).toBe(0);
      press("pointerup", surface, at(108, 90), { altKey: true });
      await expect.poll(() => onBoardChange.mock.calls.length).toBe(1);
      expect(onBoardChange.mock.lastCall![1].change.objects.map(({ id }) => id)).toContain("frame");
      await expect.poll(() => on(0, 150, 240)).toBeGreaterThan(0);
    });

    test("a drag with Shift adds to what is selected", async () => {
      const onBoardChange = vi.fn<NonNullable<WhiteboardContract["onBoardChange"]>>();
      const { on } = mountCrowd({ defaultSelection: ["beta 0"], onBoardChange });
      drag(on(480, 60), on(880, 290), { shiftKey: true });
      await expect.poll(focused).toContain("The beta group");
      await userEvent.keyboard("{Delete}");
      await expect
        .poll(() => onBoardChange.mock.lastCall?.[1].change.objects.map(({ id }) => id))
        .toEqual(["beta 0", "plan 0", "ready 0", "ship 0"]);
    });

    test("paints a frame without a title, and long text in few steps", async () => {
      const measured = vi.spyOn(CanvasRenderingContext2D.prototype, "measureText");
      const { at, picture } = mountCrowd(
        packed(
          { id: "frame", kind: "frame", order: "a1", x: 100, y: 60, width: 300, height: 80 },
          {
            id: "long",
            kind: "note",
            order: "a1",
            x: 100,
            y: 160,
            width: 200,
            height: 200,
            text: "\u4f1a".repeat(4000),
          },
        ),
      );
      await expect.poll(() => picture().length).toBe(2);
      const titleInk = () => {
        const [canvas] = picture();
        const box = canvas!.getBoundingClientRect();
        const scale = canvas!.width / box.width;
        const { x, y } = at(102, 40);
        return canvas!
          .getContext("2d")!
          .getImageData((x - box.x) * scale, (y - box.y) * scale, 40 * scale, 14 * scale)
          .data.some((value) => value > 0);
      };
      await expect.poll(titleInk).toBe(true);
      expect(measured.mock.calls.length).toBeLessThan(1500);
      measured.mockRestore();
    });

    test("a connector shows that it has focus", async () => {
      const { root, picture } = mountCrowd({ defaultSelection: ["form-home 1"] });
      await expect.poll(() => picture().length).toBe(2);
      const line = () => root.querySelector<HTMLElement>("[data-kind='connector']");
      root.querySelector<HTMLElement>("[data-object]")!.focus();
      for (let step = 0; step < 40 && !line(); step += 1) await userEvent.keyboard("{ArrowRight}");
      await expect.poll(() => line() === document.activeElement).toBe(true);
      expect(getComputedStyle(line()!.querySelector(".culmen-whiteboard__reach")!).visibility).toBe(
        "visible",
      );
    });

    test("a changed color is painted", async () => {
      const { on, picture } = mountCrowd();
      await expect.poll(() => picture().length).toBe(2);
      const color = () => colorAt(picture()[0]!, on(...plan)).join(" ");
      await expect.poll(color).not.toBe("0 0 0 0");
      const before = color();
      document.body.style.setProperty("--culmen-color-chart-1", "rgb(200 0 0)");
      await expect.poll(color).not.toBe(before);
      document.body.style.removeProperty("--culmen-color-chart-1");
    });

    test("zooming in goes back to page elements", async () => {
      const { root, picture, button, objects } = mountCrowd();
      await expect.poll(() => picture().length).toBe(2);
      for (let step = 0; step < 8; step += 1) await userEvent.click(button("Zoom in"));
      await expect.poll(() => picture().length).toBe(0);
      expect(root.querySelector("[data-picture]")).toBeNull();
      expect(objects().length).toBeGreaterThan(5);
    });
  });

  describe.runIf(scripted)("Whiteboard pen", () => {
    test.each(["light", "dark"])("passes axe with drawings in %s mode", async (mode) => {
      document.body.dataset.mode = mode;
      const { labels } = mountPen({ defaultBoard: drawnBoard });
      expect(labels()).toContain("Drawing: A ring around Plan");
      expect(count(labels(), "Drawing")).toBe(3);
      expect(await violated()).toEqual([]);
    });

    test("P starts it, each drag draws, and Escape stops", async () => {
      const { root, at, strokes, button, objects } = mountPen({ defaultTool: "select" });
      const surface = root.querySelector<HTMLElement>(".culmen-whiteboard__surface")!;
      objects()[0]!.focus();
      await userEvent.keyboard("p");
      await expect.poll(heard).toContain("Pen. Draw on the board.");
      expect(button("Teal")).toBeTruthy();
      await userEvent.click(button("Teal"));
      await userEvent.click(button("Thick"));
      expect(button("Teal").ariaPressed).toBe("true");
      expect(button("Default color").ariaPressed).toBe("false");
      drag(at(120, 400), at(220, 440));
      await expect.poll(() => strokes().length).toBe(1);
      expect(strokes()[0]).toMatchObject({
        width: 100,
        height: 40,
        color: "teal",
        thickness: "thick",
      });
      drag(at(300, 400), at(340, 400));
      await expect.poll(() => strokes().length).toBe(2);
      await expect.poll(heard).toContain("Added Drawing");
      expect(surface.dataset["tool"]).toBe("pen");
      button("Teal").focus();
      await userEvent.keyboard("{Escape}");
      expect(surface.dataset["tool"]).toBe("select");
      expect(button("Teal")).toBeNull();
      await userEvent.keyboard("p");
      expect(surface.dataset["tool"]).toBe("pen");
    });

    test("draws over an object, in the frame under it, and undo takes it back", async () => {
      const { at, box, middle, strokes, button, selected } = mountPen();
      const before = box("Rectangle: Plan");
      drag(at(120, 100), at(200, 120));
      await expect.poll(() => strokes().length).toBe(1);
      expect(strokes()[0]!.parent).toBeTruthy();
      drag(middle("Rectangle: Plan"), at(700, 300));
      await expect.poll(() => strokes().length).toBe(2);
      expect(strokes()[1]!.parent).toBeUndefined();
      expect(box("Rectangle: Plan")).toEqual(before);
      expect(selected()).toEqual([]);
      await userEvent.click(button("Undo"));
      await expect.poll(() => strokes().length).toBe(1);
    });

    test("a press makes a dot, and Escape drops a line that is not done", async () => {
      const { root, at, strokes, draft, onBoardChange } = mountPen();
      const [from, to] = [at(120, 400), at(200, 420)];
      press("pointerdown", root.querySelector(".culmen-whiteboard__surface")!, from);
      press("pointermove", document.body, to);
      await expect.poll(draft).toContain("L");
      await userEvent.keyboard("{Escape}");
      press("pointerup", document.body, to);
      await expect.poll(draft).toBe("");
      expect(onBoardChange).not.toHaveBeenCalled();
      drag(from, from);
      await expect.poll(() => strokes().length).toBe(1);
      expect(strokes()[0]!.points).toEqual([0, 0]);
    });

    test("keeps every bend that one frame brings, and Control and Z work after it", async () => {
      const { root, at, strokes, onBoardChange } = mountPen();
      const surface = root.querySelector(".culmen-whiteboard__surface")!;
      expect(root.contains(document.activeElement)).toBe(false);
      press("pointerdown", surface, at(120, 400));
      for (const [x, y] of [
        [140, 440],
        [160, 400],
        [180, 440],
      ] as const)
        press("pointermove", surface, at(x, y));
      const between = [at(200, 400), at(220, 440)].map(
        ({ x, y }) => new PointerEvent("pointermove", { clientX: x, clientY: y }),
      );
      press("pointermove", surface, at(220, 440), { coalescedEvents: between });
      press("pointerup", surface, at(220, 440));
      await expect
        .poll(() => strokes()[0]?.points)
        .toEqual([0, 0, 20, 40, 40, 0, 60, 40, 80, 0, 100, 40]);
      await userEvent.keyboard("{Control>}z{/Control}");
      await expect.poll(() => onBoardChange.mock.calls.length).toBe(2);
      expect(strokes()).toEqual([]);
    });

    test("leaves a finger to the board, which only moves when it is read only", async () => {
      const { root, at, box, draft, onBoardChange } = mountPen({ readOnly: true });
      const pane = root.querySelector(".culmen-whiteboard__pane")!;
      expect(getComputedStyle(pane).touchAction).toBe("none");
      const [x, y] = box("Rectangle: Plan") as [number, number];
      drag(at(300, 400), at(330, 420));
      await expect.poll(() => box("Rectangle: Plan").slice(0, 2)).toEqual([x + 30, y + 20]);
      expect(draft()).toBe("");
      expect(onBoardChange).not.toHaveBeenCalled();
    });

    test("shows the focus around the thickest line", () => {
      const { object, root } = mountPen({ defaultBoard: drawnBoard, defaultTool: "select" });
      object("Drawing: A ring around Plan").focus();
      const widthOf = (part: string) =>
        parseFloat(
          getComputedStyle(root.querySelector(`[data-object="ring"] .culmen-whiteboard__${part}`)!)
            .strokeWidth,
        );
      expect(widthOf("reach")).toBeGreaterThanOrEqual(widthOf("line") + 4);
    });

    test("a second finger moves and zooms the board, and draws nothing", async () => {
      const { root, at, box, draft, onBoardChange } = mountPen();
      const surface = root.querySelector(".culmen-whiteboard__surface")!;
      const [, , width] = box("Rectangle: Plan") as [number, number, number];
      const first = { pointerType: "touch" };
      const second = { pointerType: "touch", pointerId: 4322, isPrimary: false };
      press("pointerdown", surface, at(300, 400), first);
      press("pointermove", surface, at(310, 400), first);
      await expect.poll(draft).toContain("L");
      press("pointerdown", surface, at(410, 400), second);
      await expect.poll(draft).toBe("");
      press("pointermove", surface, at(260, 440), first);
      press("pointermove", surface, at(460, 440), second);
      press("pointerup", surface, at(260, 440), first);
      press("pointerup", surface, at(460, 440), second);
      await expect.poll(() => box("Rectangle: Plan")[2]).toBe(2 * width);
      expect(onBoardChange).not.toHaveBeenCalled();
    });

    test("draws only with the main button and the first pointer, and keeps the focus", () => {
      const { root, at, draft } = mountPen();
      const surface = root.querySelector(".culmen-whiteboard__surface")!;
      press("pointerdown", surface, at(300, 400), { button: 2, buttons: 2 });
      press("pointerdown", surface, at(300, 400), { pointerType: "touch", isPrimary: false });
      expect(draft()).toBe("");
      const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
      surface.dispatchEvent(down);
      expect(down.defaultPrevented).toBe(true);
    });

    test("a board that goes away in the middle of a line lets go of the pointer", async () => {
      const listeners = new Set<unknown>();
      const added = vi.spyOn(document, "addEventListener");
      const removed = vi.spyOn(document, "removeEventListener");
      onTestFinished(() => {
        added.mockRestore();
        removed.mockRestore();
      });
      const { root, at } = mountPen();
      press("pointerdown", root.querySelector(".culmen-whiteboard__surface")!, at(300, 400));
      for (const dispose of disposers.splice(0)) dispose();
      for (const [type, listener] of added.mock.calls)
        if (type === "pointermove") listeners.add(listener);
      expect(listeners.size).toBeGreaterThan(0);
      const left = () => {
        for (const [type, listener] of removed.mock.calls)
          if (type === "pointermove") listeners.delete(listener);
        return listeners.size;
      };
      await expect.poll(left).toBe(0);
    });

    test("a drawing is pressed on its line, and resized without becoming thicker", async () => {
      const { root, object, middle, selected, button, onBoardChange, strokes } = mountPen({
        defaultBoard: drawnBoard,
        defaultTool: "select",
      });
      const ring = () => object("Drawing: A ring around Plan");
      await userEvent.click(root, {
        position: positionIn(root, middle("Drawing: A ring around Plan")),
      });
      expect(selected()).toEqual(["plan"]);
      const { x, y, height } = ring().getBoundingClientRect();
      await userEvent.click(root, { position: positionIn(root, { x, y: y + height / 2 }) });
      await expect.poll(selected).toEqual(["ring"]);
      expect(button("Teal")).toBeNull();
      ring().focus();
      await userEvent.keyboard("{Enter}");
      expect(root.querySelector("textarea")).toBeNull();
      const line = lineOf(root, "ring");
      const [path, width] = [line.getAttribute("d"), getComputedStyle(line).strokeWidth];
      await userEvent.click(button("Actions"));
      await choose("Size");
      await choose("Wider");
      await expect.poll(() => onBoardChange.mock.calls.length).toBe(1);
      expect(strokes()[0]!.points).toEqual(strokesIn(drawnBoard)[0]!.points);
      expect(line.getAttribute("d")).not.toBe(path);
      expect(getComputedStyle(line).strokeWidth).toBe(width);
    });

    test("the menu changes the color and the thickness, and a copy keeps them", async () => {
      const { object, onBoardChange, strokes, root, button } = mountPen({
        defaultBoard: drawnBoard,
        defaultTool: "select",
      });
      object("Drawing: A ring around Plan").focus();
      await userEvent.keyboard(" ");
      await userEvent.click(button("Actions"));
      await choose("Thickness");
      await choose("Thin");
      await expect.poll(() => strokes()[0]?.thickness).toBe("thin");
      expect(getComputedStyle(lineOf(root, "ring")).strokeWidth).toBe("2px");
      await expect.poll(focused).toBe("Drawing: A ring around Plan");
      const copied = send("copy");
      send("paste", copied);
      await expect.poll(() => strokes().length).toBe(5);
      const [ring] = strokes();
      expect(strokes().at(-1)).toMatchObject({
        points: ring!.points,
        color: "pink",
        thickness: "thin",
      });
      expect(onBoardChange).toHaveBeenCalledTimes(2);
    });

    test("a picture of many objects shows a drawing and takes a press on it", async () => {
      const dot = { x: 100, y: 440, width: 1, height: 1, points: [0, 0] };
      const thick = { kind: "stroke", order: "a1", thickness: "thick" } as const;
      const { root, at, selected } = mount(
        packed(
          { ...thick, ...dot, id: "dot" },
          {
            id: "line",
            ...thick,
            x: 100,
            y: 300,
            width: 200,
            height: 100,
            points: [0, 0, 200, 100],
          },
        ),
      );
      const picture = () => [...root.querySelectorAll("canvas")];
      await expect.poll(() => picture().length).toBe(2);
      await expect.poll(() => colorAt(picture()[0]!, at(200, 350))[3]).toBe(255);
      expect(colorAt(picture()[0]!, at(280, 320))[3]).toBe(0);
      expect(colorAt(picture()[0]!, at(101, 441))[3]).toBe(255);
      const surface = root.querySelector<HTMLElement>(".culmen-whiteboard__surface")!;
      const click = (spot: Spot) =>
        userEvent.click(surface, { position: positionIn(surface, spot) });
      await click(at(200, 350));
      await expect.poll(selected).toEqual(["line"]);
      await click(at(280, 320));
      await expect.poll(selected).toEqual([]);
    });
  });

  describe.runIf(scripted)("Whiteboard images", () => {
    test.each(["light", "dark"])("passes axe in %s mode", async (mode) => {
      document.body.dataset.mode = mode;
      const { labels } = mountPhotos();
      expect(labels()).toContain("Image: Two hills under a low sun");
      expect(await violated()).toEqual([]);
    });

    test("loads only what resolveImage allows, and shows the description otherwise", async () => {
      const { object, shownImage } = mountPhotos({
        resolveImage: (src) => (src === photoBoard.objects[1]!.id ? src : resolvePhoto(src)),
        defaultBoard: {
          version: 1,
          objects: photoBoard.objects.map((item) =>
            item.id === "signups" ? { ...item, src: "data:image/png;base64,broken" } : item,
          ) as WhiteboardItem[],
        },
      });
      const isTextShown = (label: string) =>
        object(label).querySelector<HTMLElement>(".culmen-whiteboard__text")!.checkVisibility();
      await expect.poll(() => shownImage("trail")?.naturalWidth).toBe(480);
      expect(isTextShown("Image: Two hills under a low sun")).toBe(false);
      expect(shownImage("lost")).toBeNull();
      expect(isTextShown("Image: Floor plan of the new office")).toBe(true);
      await expect.poll(() => shownImage("signups")!.hidden).toBe(true);
      expect(isTextShown("Image: Sign-ups in four weeks, highest in the last")).toBe(true);
    });

    test("loads nothing without resolveImage, and takes no image without uploadImage", () => {
      const { root, button, drop, at } = mountPhotos({
        resolveImage: undefined as never,
        uploadImage: undefined as never,
      });
      expect(root.querySelector("img")).toBeNull();
      expect(button("Image")).toBeNull();
      expect(drop(at(400, 400), redPixel("a.svg"))).toBe(false);
    });

    test("a dropped image shows faintly, then joins the board where it was dropped", async () => {
      const { promise, resolve: finish } = Promise.withResolvers<string>();
      const uploadImage = vi.fn(() => promise);
      const { root, at, drop, images, onBoardChange, button } = mountPhotos({ uploadImage });
      expect(drop(at(400, 400), redPixel("a.svg"), new File(["x"], "x.txt"))).toBe(true);
      const coming = () => root.querySelector(".culmen-whiteboard__coming");
      await expect.poll(coming).toBeTruthy();
      await expect.poll(() => uploadImage.mock.calls.length).toBe(1);
      expect(onBoardChange).not.toHaveBeenCalled();
      finish("photo.png");
      await expect.poll(() => images().length).toBe(4);
      const { x, y } = root.querySelector(".culmen-whiteboard__surface")!.getBoundingClientRect();
      const middle = at(400, 400);
      expect(images().at(-1)).toMatchObject({
        src: "photo.png",
        x: Math.round(middle.x - x - 30),
        y: Math.round(middle.y - y - 15),
        width: 60,
        height: 30,
      });
      expect(coming()).toBeNull();
      await expect.poll(heard).toContain("Added Image, no description.");
      await userEvent.click(button("Undo"));
      await expect.poll(() => images().length).toBe(3);
    });

    test("pasted images lie beside each other, and copied text still wins", async () => {
      const { object, images, onBoardChange } = mountPhotos();
      object("Image: Two hills under a low sun").focus();
      send("paste", filled(redPixel("a.svg"), redPixel("b.svg", 1000, 500)));
      await expect.poll(() => images().length).toBe(5);
      const [small, large] = images()
        .slice(-2)
        .toSorted((a, b) => a.width - b.width) as [WhiteboardImage, WhiteboardImage];
      expect(large).toMatchObject({ width: 480, height: 240 });
      expect(large.x).toBe(small.x + small.width + 24);
      const both = filled(redPixel("c.svg"));
      both.setData("text/plain", "Words");
      send("paste", both);
      await expect
        .poll(() => onBoardChange.mock.lastCall![0].objects.some(({ text }) => text === "Words"))
        .toBe(true);
      expect(images()).toHaveLength(5);
    });

    test("I and the tool choose files", async () => {
      const chosen = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(function (
        this: HTMLInputElement,
      ) {
        this.files = filled(redPixel("a.svg")).files;
        this.dispatchEvent(new Event("change"));
      });
      onTestFinished(() => chosen.mockRestore());
      const { button, images, object } = mountPhotos();
      await userEvent.click(button("Image"));
      await expect.poll(() => images().length).toBe(4);
      object("Image: Two hills under a low sun").focus();
      await userEvent.keyboard("i");
      await expect.poll(() => images().length).toBe(5);
      const [first, second] = images()
        .slice(3)
        .map(({ x, y }) => `${x} ${y}`);
      expect(second).not.toBe(first);
    });

    test("an upload that fails is said, tried again or dismissed", async () => {
      const uploadImage = vi.fn(() => Promise.reject<string>(new Error("offline")));
      const { root, at, drop, images, onBoardChange } = mountPhotos({ uploadImage });
      const notice = () => root.querySelector(".culmen-whiteboard__notice");
      const answer = (label: string) =>
        userEvent.click(
          [...notice()!.querySelectorAll("button")].find((each) => each.textContent === label)!,
        );
      drop(at(400, 400), redPixel("a.svg"), redPixel("b.svg"));
      await expect.poll(() => notice()?.textContent).toContain("2 images were not uploaded.");
      await expect.poll(heard).toContain("2 images were not uploaded.");
      expect(await violated()).toEqual([]);
      expect(root.querySelector(".culmen-whiteboard__coming")).toBeNull();
      uploadImage.mockImplementationOnce(() => Promise.resolve("photo.png"));
      await answer("Try again");
      await expect.poll(() => images().length).toBe(4);
      await expect.poll(() => notice()?.textContent).toContain("1 image was not uploaded.");
      expect(onBoardChange).toHaveBeenCalledTimes(1);
      await answer("Dismiss");
      await expect.poll(notice).toBeNull();
      expect(root.contains(document.activeElement)).toBe(true);
    });

    test("a failure is said also when another upload finishes after it", async () => {
      const slow = Promise.withResolvers<string>();
      const uploadImage = vi
        .fn(() => slow.promise)
        .mockImplementationOnce(() => Promise.reject<string>(new Error("offline")));
      const { at, drop, images } = mountPhotos({ uploadImage });
      drop(at(400, 400), redPixel("a.svg"), redPixel("b.svg"));
      await expect.poll(() => uploadImage.mock.calls.length).toBe(2);
      slow.resolve("photo.png");
      await expect.poll(() => images().length).toBe(4);
      await expect.poll(heard).toContain("1 image was not uploaded.");
    });

    test("an app that refuses an image is not asked to store it again", async () => {
      const onBoardChange = vi.fn<NonNullable<WhiteboardContract["onBoardChange"]>>((_, details) =>
        details.cancel(),
      );
      const { root, at, drop, uploadImage, labels } = mountPhotos({ onBoardChange });
      drop(at(400, 400), redPixel("a.svg"));
      await expect.poll(() => onBoardChange.mock.calls.length).toBe(1);
      await expect.poll(() => root.querySelector(".culmen-whiteboard__coming")).toBeNull();
      expect(root.querySelector(".culmen-whiteboard__notice")).toBeNull();
      expect(labels()).toHaveLength(4);
      expect(uploadImage).toHaveBeenCalledTimes(1);
    });

    test("takes a file dropped on the tools, and one pasted with its name", async () => {
      const { root, drop, images, object } = mountPhotos();
      const tools = root.querySelector(".culmen-whiteboard__tools")!.getBoundingClientRect();
      expect(drop({ x: tools.x + 4, y: tools.y + 4 }, redPixel("a.svg"))).toBe(true);
      await expect.poll(() => images().length).toBe(4);
      object("Image: Two hills under a low sun").focus();
      const named = filled(redPixel("b.svg"));
      named.setData("text/plain", "b.svg");
      send("paste", named);
      await expect.poll(() => images().length).toBe(5);
    });

    test.runIf(renderGiven)("a new resolveImage shows and hides what is there", async () => {
      let given: ReturnType<RenderGiven>;
      const { shownImage } = mountPhotos({}, (host) => {
        given = renderGiven!(photoBoard, host, { resolveImage: () => null });
        return given.dispose;
      });
      expect(shownImage("trail")).toBeNull();
      given!.set(photoBoard, { resolveImage: (src) => src });
      await expect.poll(() => shownImage("trail")).toBeTruthy();
      given!.set(photoBoard, { resolveImage: () => null });
      await expect.poll(() => shownImage("trail")).toBeNull();
    });

    test.runIf(renderGiven)("a new resolveImage changes the painted picture", async () => {
      const [trail] = photoBoard.objects as [WhiteboardItem];
      const { defaultBoard, defaultView } = packed({ ...trail, x: 60, y: 200 } as WhiteboardItem);
      let given: ReturnType<RenderGiven>;
      const { root, at } = mount({}, (host) => {
        given = renderGiven!(defaultBoard!, host, {
          defaultView: defaultView!,
          resolveImage: () => null,
        });
        return given.dispose;
      });
      const color = () => {
        const picture = root.querySelector("canvas");
        return picture && colorAt(picture, at(80, 215)).slice(0, 3);
      };
      await expect.poll(color).toBeTruthy();
      expect(color()).not.toEqual([159, 211, 245]);
      given!.set(defaultBoard!, { resolveImage: (src) => src });
      await expect.poll(color).toEqual([159, 211, 245]);
    });

    test.runIf(renderGiven)("asks once for the address of a painted image", async () => {
      const [trail] = photoBoard.objects as [WhiteboardItem];
      const { defaultBoard, defaultView } = packed({ ...trail, x: 60, y: 200 } as WhiteboardItem);
      const first = vi.fn((src: string) => `${src}#${first.mock.calls.length}`);
      let given: ReturnType<RenderGiven>;
      const { root, at } = mount({}, (host) => {
        given = renderGiven!(defaultBoard!, host, {
          defaultView: defaultView!,
          resolveImage: first,
        });
        return given.dispose;
      });
      const color = () => {
        const picture = root.querySelector("canvas");
        return picture && colorAt(picture, at(80, 215)).slice(0, 3);
      };
      await expect.poll(color).toEqual([159, 211, 245]);
      const { length } = first.mock.calls;
      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(first).toHaveBeenCalledTimes(length);
      const second = vi.fn(() => "data:image/png;base64,broken");
      given!.set(defaultBoard!, { resolveImage: second });
      await expect.poll(() => second.mock.calls.length).toBeGreaterThan(0);
      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(color()).toEqual([159, 211, 245]);
    });

    test("an image dropped in a frame goes into it", async () => {
      const { at, drop, onBoardChange } = mountPhotos({ defaultBoard: launchBoard });
      drop(at(400, 240), redPixel("a.svg"));
      await expect
        .poll(() => onBoardChange.mock.lastCall?.[0].objects.at(-1))
        .toMatchObject({ kind: "image", parent: "ideas" });
    });

    test("an upload that ends after the board is gone changes nothing", async () => {
      const { promise, resolve: finish } = Promise.withResolvers<string>();
      const uploadImage = vi.fn(() => promise);
      const { at, drop, onBoardChange } = mountPhotos({ uploadImage });
      drop(at(400, 400), redPixel("a.svg"));
      await expect.poll(() => uploadImage.mock.calls.length).toBe(1);
      for (const dispose of disposers.splice(0)) dispose();
      finish("photo.png");
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(onBoardChange).not.toHaveBeenCalled();
    });

    test("several images keep their proportions, also after many small steps", async () => {
      const { root, images } = mountPhotos({ defaultSelection: ["trail", "signups"] });
      root.querySelector<HTMLElement>('[data-side="se"]')!.focus();
      const ratios = () =>
        images()
          .slice(0, 2)
          .map(({ width, height }) => width / height);
      for (let step = 0; step < 12; step += 1) await userEvent.keyboard("{ArrowLeft}");
      await expect.poll(() => images()[0]!.width).toBeLessThan(320);
      for (const ratio of ratios()) expect(ratio).toBeCloseTo(4 / 3, 2);
    });

    test("an image does not line up with others while it is resized", async () => {
      const { root, images } = mountPhotos({ defaultSelection: ["signups"] });
      const { x, y } = root.querySelector('[data-side="se"]')!.getBoundingClientRect();
      drag({ x: x + 4, y: y + 4 }, { x: x + 40, y: y + 31 });
      await expect.poll(() => images()[1]!.width).toBe(276);
      expect(images()[1]!.height).toBe(207);
    });

    test("Enter writes the description, and the menu keeps the proportions", async () => {
      const { object, images, box, button } = mountPhotos();
      object("Image: Two hills under a low sun").focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(focused).toBe("Image description");
      await userEvent.keyboard("Hills{Enter}");
      await expect.poll(focused).toBe("Image: Hills");
      expect(images()[0]).toMatchObject({ text: "Hills", width: 320, height: 240 });
      await userEvent.click(button("Actions"));
      await choose("Size");
      await choose("Wider");
      await expect.poll(() => images()[0]!.width).toBe(360);
      expect(images()[0]!.height).toBe(270);
      expect(box("Image: Hills").slice(2)).toEqual([360, 270]);
    });

    test("a picture of many objects paints an image, or its description", async () => {
      const [trail] = photoBoard.objects as [WhiteboardItem];
      const { root, at } = mount({
        ...packed({ ...trail, x: 60, y: 200 } as WhiteboardItem),
        resolveImage: resolvePhoto,
      });
      const picture = () => root.querySelector("canvas");
      await expect.poll(picture).toBeTruthy();
      await expect
        .poll(() => colorAt(picture()!, at(80, 215)).slice(0, 3))
        .toEqual([159, 211, 245]);
    });
  });

  describe.runIf(scripted)("Whiteboard with other people", () => {
    test.each(["light", "dark"])("passes axe in %s mode", async (mode) => {
      document.body.dataset.mode = mode;
      mountPeople();
      expect(await violated()).toEqual([]);
    });

    test("shows where people point, at the same size at every zoom", async () => {
      const { tags, tag, placeOf } = mountPeople({ defaultView: { x: 10, y: 20, zoom: 0.5 } });
      expect(tags()).toHaveLength(3);
      await expect.poll(() => placeOf("Mira")).toEqual([10 + 330 / 2, 20 + 180 / 2]);
      const { width } = tag("Mira").querySelector("svg")!.getBoundingClientRect();
      expect(Math.round(width)).toBe(18);
    });

    test("outlines what each person selected, and names a person who points nowhere", async () => {
      const { tag, outline, box } = mountPeople();
      const [x = 0, y = 0, width = 0, height = 0] = box("Diamond: Ready?, selected by Tom");
      expect(outline(1).getAttribute("d")).toBe(
        `M${704 - 4} ${24 - 4}h${width + 8}v${height + 8}h${-width - 8}z`,
      );
      const name = tag("Tom").querySelector("span")!.getBoundingClientRect();
      expect(Math.round(name.x)).toBe(x - 4);
      expect(Math.round(name.bottom)).toBe(y - 4);
      expect(getComputedStyle(tag("Tom").querySelector("svg")!).display).toBe("none");
      expect(tag("Mira").dataset["color"]).not.toBe(tag("Tom").dataset["color"]);
    });

    test("a screen reader hears who selected an object", () => {
      const { labels } = mountPeople({
        people: [
          { id: "a", name: "Mira", selection: ["plan", "ship"] },
          { id: "b", name: "Tom", selection: ["plan"] },
        ],
      });
      expect(labels()).toContain("Rectangle: Plan, selected by Mira and Tom");
      expect(labels()).toContain("Ellipse: Ship, selected by Mira");
      expect(labels()).toContain("Text: Next release");
    });

    test("names stand above each other at one object, and beside the arrow in Hebrew", () => {
      const { tag } = mountPeople({
        people: [
          { id: "a", name: "Mira", selection: ["ship"] },
          { id: "b", name: "Tom", selection: ["ship"] },
          { id: "c", name: "מירה כהן", pointer: { x: 300, y: 360 } },
        ],
      });
      const nameBox = (name: string) => tag(name).querySelector("span")!.getBoundingClientRect();
      expect(nameBox("Tom").x).toBe(nameBox("Mira").x);
      expect(nameBox("Tom").bottom).toBeLessThanOrEqual(nameBox("Mira").top);
      const arrow = tag("מירה כהן").querySelector("svg")!.getBoundingClientRect();
      expect(nameBox("מירה כהן").x).toBeGreaterThan(arrow.x + 10);
    });

    test("the name is at the first object, and above the title of a frame", () => {
      const { tag, root, outline } = mountPeople({
        people: [
          { id: "a", name: "Mira", selection: ["gone", "ship", "plan"] },
          { id: "b", name: "Tom", selection: ["ideas", "ship"] },
        ],
      });
      const nameBox = (name: string) => tag(name).querySelector("span")!.getBoundingClientRect();
      const ship = [...root.querySelectorAll("[data-kind]")].find((object) =>
        object.textContent?.includes("Ship"),
      )!;
      expect(Math.round(nameBox("Mira").x)).toBe(Math.round(ship.getBoundingClientRect().x) - 4);
      const title = root.querySelector(".culmen-whiteboard__title")!.getBoundingClientRect();
      expect(nameBox("Tom").bottom).toBeLessThanOrEqual(title.top + 2);
      expect(outline(0).getAttribute("d")!.match(/M/g)).toHaveLength(2);
    });

    test("any id is fine for an object, and one that is not on the board is left out", () => {
      const [first] = launchBoard.objects as [WhiteboardItem];
      const { labels, outline } = mountPeople({
        defaultBoard: { version: 1, objects: [{ ...first, id: "constructor" }] },
        people: [{ id: "a", name: "Mira", selection: ["toString", "gone"] }],
      });
      expect(labels()).toEqual(["Frame: What went well"]);
      expect(outline(0).getAttribute("d")).toBeFalsy();
    });

    test("a pointer that is not two numbers is left out", () => {
      const { tag } = mountPeople({
        people: [
          { id: "a", name: "Mira", pointer: { x: "0px);color:red;(" as unknown as number, y: 1 } },
          { id: "b", name: "Tom", pointer: { x: Number.NaN, y: 1 }, selection: ["ship"] },
        ],
      });
      expect(tag("Mira").getAttribute("style")).toMatch(/^display: ?none;?$/);
      expect(tag("Tom").dataset["pointing"]).toBeUndefined();
      expect(tag("Tom").getAttribute("style")).toContain("translate(700px");
    });

    test("a second finger does not move the pointer", async () => {
      const onPointerChange = vi.fn<NonNullable<WhiteboardContract["onPointerChange"]>>();
      const { root, at } = mountPeople({ onPointerChange });
      const surface = root.querySelector(".culmen-whiteboard__surface")!;
      press("pointermove", surface, at(300, 300), { pointerType: "touch" });
      await expect.poll(() => onPointerChange.mock.calls).toHaveLength(1);
      const second = { pointerType: "touch", pointerId: 4322, isPrimary: false };
      press("pointermove", surface, at(100, 100), second);
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      expect(onPointerChange).toHaveBeenCalledTimes(1);
    });

    test("a lifted finger and a board that goes away end the pointer", async () => {
      const onPointerChange = vi.fn<NonNullable<WhiteboardContract["onPointerChange"]>>();
      const { root, at } = mountPeople({ onPointerChange });
      const surface = root.querySelector(".culmen-whiteboard__surface")!;
      const touch = { pointerType: "touch" };
      press("pointermove", surface, at(300, 300), touch);
      await expect.poll(() => onPointerChange.mock.lastCall?.[0]).toBeTruthy();
      press("pointerup", document.body, at(300, 300), touch);
      await expect.poll(() => onPointerChange.mock.lastCall).toEqual([null]);
      press("pointermove", surface, at(320, 300));
      await expect.poll(() => onPointerChange.mock.lastCall?.[0]).toBeTruthy();
      for (const dispose of disposers.splice(0)) dispose();
      expect(onPointerChange.mock.lastCall).toEqual([null]);
    });

    test("an outline follows an object while this person drags it", async () => {
      const { outline, middle, object } = mountPeople();
      const before = outline(1).getBoundingClientRect();
      const from = middle("Diamond: Ready?, selected by Tom");
      const target = object("Diamond: Ready?, selected by Tom");
      press("pointerdown", target, from);
      press("pointermove", target, { x: from.x + 20, y: from.y + 20 });
      press("pointermove", target, { x: from.x + 60, y: from.y + 40 }, { altKey: true });
      await expect.poll(() => Math.round(outline(1).getBoundingClientRect().x - before.x)).toBe(60);
      press("pointerup", target, { x: from.x + 60, y: from.y + 40 });
    });

    test("one outline goes around more than 100 selected objects", () => {
      const { defaultBoard } = packed();
      const { outline } = mountPeople({
        defaultBoard: defaultBoard!,
        people: [{ id: "a", name: "Ada", selection: defaultBoard!.objects.map(({ id }) => id) }],
      });
      expect(outline(0).getAttribute("d")!.match(/M/g)).toHaveLength(1);
    });

    test("tells the app where this person points on the board", async () => {
      const onPointerChange = vi.fn<NonNullable<WhiteboardContract["onPointerChange"]>>();
      const { root, at } = mountPeople({
        onPointerChange,
        defaultView: { x: 40, y: 20, zoom: 0.5 },
      });
      const surface = root.querySelector(".culmen-whiteboard__surface")!;
      const frame = surface.getBoundingClientRect();
      const spot = { x: frame.x + 240, y: frame.y + 220 };
      press("pointermove", surface, at(300, 300));
      press("pointermove", surface, spot);
      await expect.poll(() => onPointerChange.mock.lastCall).toEqual([{ x: 400, y: 400 }]);
      expect(onPointerChange).toHaveBeenCalledTimes(1);
      surface.dispatchEvent(
        new WheelEvent("wheel", { deltaY: 50, bubbles: true, cancelable: true }),
      );
      await expect.poll(() => onPointerChange.mock.lastCall).toEqual([{ x: 400, y: 500 }]);
      surface.dispatchEvent(new PointerEvent("pointerleave", { isPrimary: true }));
      await expect.poll(() => onPointerChange.mock.lastCall).toEqual([null]);
    });

    test.each(["select", "pen", "note"] as const)(
      "keeps telling it during a drag with the %s tool",
      async (defaultTool) => {
        const onPointerChange = vi.fn<NonNullable<WhiteboardContract["onPointerChange"]>>();
        const { root } = mountPeople({ onPointerChange, defaultTool });
        const surface = root.querySelector(".culmen-whiteboard__surface")!;
        const { x, y } = surface.getBoundingClientRect();
        press("pointerdown", surface, { x: x + 100, y: y + 340 });
        press("pointermove", surface, { x: x + 120, y: y + 350 });
        press("pointermove", surface, { x: x + 160, y: y + 360 });
        const place = defaultTool === "select" ? { x: 100, y: 340 } : { x: 160, y: 360 };
        await expect.poll(() => onPointerChange.mock.lastCall).toEqual([place]);
        press("pointerup", surface, { x: x + 160, y: y + 360 });
      },
    );

    test.runIf(renderGiven)("people move, come and leave", async () => {
      let given: ReturnType<RenderGiven>;
      const { tags, tag, placeOf, labels } = mountPeople({}, (host) => {
        given = renderGiven!(launchBoard, host, {
          defaultView: { x: 0, y: 0, zoom: 1 },
          people: boardPeople,
        });
        return given.dispose;
      });
      const [mira] = boardPeople as [WhiteboardPerson];
      const kept = tag("Mira");
      given!.set(launchBoard, {
        people: [
          { ...mira, pointer: { x: 40, y: 60 }, selection: ["ship"] },
          { id: "new", name: "Ines" },
        ],
      });
      await expect.poll(() => placeOf("Mira")).toEqual([40, 60]);
      expect(tag("Mira")).toBe(kept);
      expect(tags()).toHaveLength(2);
      expect(tag("Ines").checkVisibility()).toBe(false);
      await expect.poll(labels).toContain("Ellipse: Ship, selected by Mira");
      expect(labels()).toContain("Rectangle: Plan");
      given!.set(launchBoard, { people: [] });
      await expect.poll(tags).toEqual([]);
    });
  });
}
