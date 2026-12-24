import "@culmen/tokens/theme.css";
import { changedBy, type ComponentSpec } from "@culmen/core";
import type { Flow, FlowChangeDetails, FlowKind } from "@culmen/core/engines/canvas";
import spec from "@culmen/core/specs/flow-canvas";
import axe from "axe-core";
import { afterEach, beforeAll, describe, expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { renderMarkup, structure, type Structure } from "./markup.ts";

const input = { id: "in", label: "In" };
const output = { id: "out", label: "Next" };

export const flowFixture: { kinds: FlowKind[]; flow: Flow } = {
  kinds: [
    { id: "trigger", label: "Trigger", outputs: [{ ...output, most: 1 }] },
    {
      id: "check",
      label: "Check",
      inputs: [input],
      outputs: [
        { id: "yes", label: "Yes" },
        { id: "no", label: "No" },
      ],
    },
    { id: "mail", label: "Send an email", inputs: [input], outputs: [output] },
    { id: "message", label: "Post a message", inputs: [input] },
  ],
  flow: {
    nodes: [
      { id: "new", kind: "trigger", label: "New ticket", x: 0, y: 80 },
      { id: "urgent", kind: "check", label: "Is it urgent?", x: 320, y: 80 },
      { id: "team", kind: "message", label: "Tell the team", x: 640, y: 16 },
      { id: "reply", kind: "mail", label: "Send a reply", x: 640, y: 160 },
    ],
    links: [
      { id: "1", from: "new", output: "out", to: "urgent", input: "in" },
      { id: "2", from: "urgent", output: "yes", to: "team", input: "in" },
      { id: "3", from: "urgent", output: "no", to: "reply", input: "in" },
    ],
  },
};

export interface FlowCanvasContract {
  class?: string;
  readOnly?: boolean;
  defaultFlow?: Flow;
  onFlowChange?: (flow: Flow, details: FlowChangeDetails) => void;
}

export type Render = (props: FlowCanvasContract, container: HTMLElement) => () => void;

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

const watch = () => vi.fn<NonNullable<FlowCanvasContract["onFlowChange"]>>();

const menuItem = (label: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find(
    (entry) => entry.textContent === label,
  );

const choose = async (label: string) => {
  await expect.poll(() => menuItem(label)).toBeDefined();
  await userEvent.click(menuItem(label)!);
};

const highlighted = () => document.activeElement!.textContent;

const heard = () =>
  [
    ...document.querySelectorAll(
      '[aria-live="assertive"], [role="alert"], [data-ui-sdk-announcer="assertive"]',
    ),
  ]
    .map((region) => region.textContent)
    .join(" ");

export function describeFlowCanvas(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  beforeAll(() => page.viewport(1280, 800));

  const mount = (props: FlowCanvasContract = {}) => {
    const host = document.createElement("main");
    host.style.cssText =
      "inline-size: 60rem; block-size: 28rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(props, host));
    const root = host.querySelector<HTMLElement>(".culmen-flow-canvas")!;
    const handles = () => [...root.querySelectorAll<HTMLElement>(".culmen-flow-canvas__handle")];
    const handle = (label: string) => handles().find((entry) => entry.textContent === label)!;
    const button = (label: string) => root.querySelector<HTMLElement>(`[aria-label="${label}"]`)!;
    const dot = (label: string, at = 0) =>
      handle(label)
        .closest("[data-node]")!
        .querySelectorAll<HTMLElement>(".culmen-flow-canvas__dot")[at]!;
    const place = (label: string) => {
      const { x, y } = handle(label).closest("[data-node]")!.getBoundingClientRect();
      return { x: Math.round(x), y: Math.round(y) };
    };
    const labels = () => handles().map((entry) => entry.textContent);
    const says = (label: string) => {
      const [id] = handle(label).getAttribute("aria-describedby")!.split(" ");
      return document.getElementById(id!)!.textContent;
    };
    const lines = () => root.querySelectorAll(".culmen-flow-canvas__line").length;
    return { root, handle, button, dot, place, labels, says, lines };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("FlowCanvas in %s mode", (mode) => {
    test.each([{}, { readOnly: true }])("%j passes axe", async (props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("FlowCanvas spec conformance", () => {
    test("renders the markup in the spec", () => {
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec as ComponentSpec)({}, expected));
      expect(contract(structure(mount().root))).toEqual(
        contract(structure(expected.firstElementChild!)),
      );
    });

    test("names each node and says what it is linked to", () => {
      const { says } = mount();
      expect(says("Is it urgent?")).toBe(
        "Check; linked from New ticket; linked to Tell the team by Yes and Send a reply by No",
      );
    });

    test("nodes take two tab stops: a node and its menu", () => {
      const { root } = mount();
      const stops = [
        ...root.querySelectorAll<HTMLElement>(".culmen-flow-canvas__nodes :is(a, button)"),
      ].filter((element) => element.tabIndex >= 0);
      expect(stops.map((stop) => stop.getAttribute("aria-label") ?? stop.textContent)).toEqual([
        "New ticket",
        "Actions for New ticket",
      ]);
    });

    test("defines every documented CSS variable and forwards class", () => {
      const { root } = mount({ class: "app-flow" });
      const style = getComputedStyle(root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
      expect(root.classList.contains("app-flow")).toBe(true);
    });
  });

  describe.runIf(scripted)("FlowCanvas from the keyboard", () => {
    test("the arrow keys go to the nearest node that way", async () => {
      const { handle } = mount();
      handle("New ticket").focus();
      const visited: (string | null)[] = [];
      for (const key of ["ArrowRight", "ArrowRight", "ArrowDown", "ArrowLeft", "End", "Home"]) {
        await userEvent.keyboard(`{${key}}`);
        visited.push(highlighted());
      }
      expect(visited).toEqual([
        "Is it urgent?",
        "Send a reply",
        "Send a reply",
        "Is it urgent?",
        "Send a reply",
        "New ticket",
      ]);
    });

    test("Alt and an arrow key moves the node one step", async () => {
      const onFlowChange = watch();
      const { handle, place } = mount({ onFlowChange });
      const before = place("New ticket");
      handle("New ticket").focus();
      await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
      await expect.poll(() => place("New ticket")).toEqual({ x: before.x, y: before.y + 16 });
      expect(highlighted()).toBe("New ticket");
      expect(onFlowChange).toHaveBeenCalledOnce();
      const [flow, details] = onFlowChange.mock.calls[0]!;
      expect(flow.nodes[0]).toEqual({ ...flowFixture.flow.nodes[0], y: 96 });
      expect(details.source).toBe("keyboard");
      expect(changedBy(details)).toBe("person");
    });

    test("C, an arrow key and Enter connect two nodes", async () => {
      const onFlowChange = watch();
      const { handle, lines, says } = mount({ onFlowChange });
      handle("Send a reply").focus();
      await userEvent.keyboard("c");
      await expect.poll(heard).toContain("Connecting from Send a reply.");
      await userEvent.keyboard("{ArrowUp}");
      await expect.poll(heard).toContain("To Tell the team.");
      await userEvent.keyboard("{Enter}");
      await expect.poll(lines).toBe(4);
      expect(says("Send a reply")).toContain("linked to Tell the team");
      expect(onFlowChange).toHaveBeenCalledOnce();
      await expect.poll(heard).toContain("Connected Send a reply to Tell the team.");
      expect(highlighted()).toBe("Send a reply");
    });

    test("Escape stops connecting and changes nothing", async () => {
      const onFlowChange = watch();
      const { root, handle } = mount({ onFlowChange });
      const source = handle("Send a reply");
      source.focus();
      await userEvent.keyboard("c");
      await expect.poll(() => root.textContent).toContain("Choose where to connect");
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => root.textContent).not.toContain("Choose where to connect");
      await userEvent.keyboard("c");
      const stop = () =>
        [...root.querySelectorAll("button")].find(({ textContent }) => textContent === "Cancel");
      await expect.poll(stop).toBeDefined();
      await userEvent.click(stop()!);
      expect(document.activeElement).toBe(source);
      expect(onFlowChange).not.toHaveBeenCalled();
    });

    test("Delete removes the node and its links, and focus goes to the node before", async () => {
      const { handle, labels, lines } = mount();
      handle("Is it urgent?").focus();
      await userEvent.keyboard("{Delete}");
      await expect.poll(labels).toEqual(["New ticket", "Tell the team", "Send a reply"]);
      expect(lines()).toBe(0);
      await expect.poll(highlighted).toBe("New ticket");
      await expect.poll(heard).toContain("Removed Is it urgent?.");
    });

    test("removing every node leaves focus on the button that adds the first", async () => {
      const { root, handle, labels } = mount();
      handle("New ticket").focus();
      await userEvent.keyboard("{Control>}a{/Control}{Delete}");
      await expect.poll(labels).toEqual([]);
      await expect.poll(highlighted).toBe("Add the first one");
      await userEvent.keyboard("{Enter}");
      await expect.poll(highlighted).toBe("Trigger");
      await userEvent.keyboard("{Enter}");
      await expect.poll(labels).toEqual(["Trigger"]);
      await expect.poll(highlighted).toBe("Trigger");
      expect(root.contains(document.activeElement)).toBe(true);
    });

    test("undoing an added node keeps focus on the canvas", async () => {
      const { button, handle, labels } = mount();
      await userEvent.click(button("Actions for Send a reply"));
      await choose("Add after");
      await choose("Post a message");
      await expect.poll(highlighted).toBe("Post a message");
      await userEvent.keyboard("{Control>}z{/Control}");
      await expect.poll(labels).toHaveLength(4);
      await expect.poll(() => document.activeElement).toBe(handle("Send a reply"));
      await userEvent.keyboard("{Control>}{Shift>}z{/Shift}{/Control}");
      await expect.poll(labels).toHaveLength(5);
    });

    test("undo and redo go through the changes, by key and by button", async () => {
      const { handle, button, labels, lines } = mount();
      handle("Send a reply").focus();
      await userEvent.keyboard("{Delete}");
      await expect.poll(lines).toBe(2);
      await userEvent.keyboard("{Control>}z{/Control}");
      await expect.poll(labels).toHaveLength(4);
      expect(lines()).toBe(3);
      await userEvent.click(button("Redo"));
      await expect.poll(labels).toHaveLength(3);
      await userEvent.click(button("Undo"));
      await expect.poll(labels).toHaveLength(4);
      expect(button("Undo").getAttribute("aria-disabled")).toBe("true");
    });

    test("right-to-left keeps the canvas and its arrow keys as they are", async () => {
      document.documentElement.dir = "rtl";
      onTestFinished(() => document.documentElement.removeAttribute("dir"));
      const { handle, place } = mount();
      expect(place("New ticket").x).toBeLessThan(place("Is it urgent?").x);
      handle("New ticket").focus();
      await userEvent.keyboard("{ArrowRight}");
      expect(highlighted()).toBe("Is it urgent?");
    });
  });

  describe.runIf(scripted)("FlowCanvas from its menus", () => {
    test("adds after a node, links it and focuses it", async () => {
      const onFlowChange = watch();
      const { button, handle, labels, says } = mount({ onFlowChange });
      button("Actions for Send a reply").focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(highlighted).toBe("Add after");
      await userEvent.keyboard("{ArrowRight}");
      await expect.poll(highlighted).toBe("Check");
      await userEvent.keyboard("{Enter}");
      await expect.poll(labels).toHaveLength(5);
      expect(says("Check")).toContain("linked from Send a reply");
      await expect.poll(() => document.activeElement).toBe(handle("Check"));
      expect(onFlowChange).toHaveBeenCalledOnce();
      expect(onFlowChange.mock.calls[0]![1].reason).toBe("add");
    });

    test("adds on the link of an output that takes no more", async () => {
      const { button, says } = mount();
      await userEvent.click(button("Actions for New ticket"));
      await choose("Add after");
      await choose("Send an email");
      await expect.poll(() => says("New ticket")).toBe("Trigger; linked to Send an email");
      expect(says("Is it urgent?")).toContain("linked from Send an email");
    });

    test("connects, moves, disconnects and removes", async () => {
      const { button, handle, labels, lines, place } = mount();
      await userEvent.click(button("Actions for Send a reply"));
      await choose("Connect…");
      await expect.poll(highlighted).toBe("Send a reply");
      await userEvent.keyboard("{ArrowUp}{Enter}");
      await expect.poll(lines).toBe(4);

      const before = place("Tell the team");
      await userEvent.click(button("Actions for Tell the team"));
      await choose("Move");
      await choose("Left");
      await expect.poll(() => place("Tell the team").x).toBe(before.x - 32);
      await userEvent.keyboard("{Escape}{Escape}");
      await expect.poll(() => document.activeElement).toBe(button("Actions for Tell the team"));

      await userEvent.click(button("Actions for Tell the team"));
      await choose("Disconnect");
      await choose("From Send a reply");
      await expect.poll(lines).toBe(3);

      await userEvent.click(button("Actions for Tell the team"));
      await choose("Remove");
      await expect.poll(labels).toEqual(["New ticket", "Is it urgent?", "Send a reply"]);
      await expect.poll(() => document.activeElement).toBe(handle("Is it urgent?"));
    });

    test("a press on a link offers to add there or remove it", async () => {
      const { root, lines } = mount();
      root
        .querySelector('[data-link="2"]')!
        .dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: 300, clientY: 100 }));
      await choose("Remove link");
      await expect.poll(lines).toBe(2);
    });
  });

  describe.runIf(scripted)("FlowCanvas with a pointer", () => {
    test("dragging moves a node, as one change", async () => {
      const onFlowChange = watch();
      const { root, handle, place } = mount({ onFlowChange });
      const before = place("New ticket");
      const surface = root.getBoundingClientRect();
      await userEvent.dragAndDrop(handle("New ticket"), root, {
        steps: 8,
        targetPosition: { x: 200, y: 320 },
      } as object);
      await expect.poll(() => place("New ticket").y).toBeGreaterThan(before.y + 80);
      expect(place("New ticket").y).toBeLessThan(surface.bottom);
      expect(onFlowChange).toHaveBeenCalledOnce();
      expect(onFlowChange.mock.calls[0]![1]).toMatchObject({ reason: "drag", source: "mouse" });
    });

    test("a line keeps to its node when the node grows while it moves", async () => {
      const { root, handle, dot } = mount();
      const node = handle("Is it urgent?").closest<HTMLElement>("[data-node]")!;
      const line = root.querySelector<SVGPathElement>('[data-link="1"] .culmen-flow-canvas__line')!;
      const apart = () => {
        const { x, y } = line.getPointAtLength(line.getTotalLength());
        const end = new DOMPoint(x, y).matrixTransform(line.getScreenCTM()!);
        const { top, height } = dot("Is it urgent?").getBoundingClientRect();
        return Math.abs(end.y - top - height / 2);
      };
      const { x, y } = handle("Is it urgent?").getBoundingClientRect();
      const send = (type: string, by: number) =>
        handle("Is it urgent?").dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            pointerId: 1,
            isPrimary: true,
            pointerType: "mouse",
            button: type === "pointermove" ? -1 : 0,
            buttons: type === "pointerup" ? 0 : 1,
            clientX: x + 5,
            clientY: y + 5 + by,
          }),
        );
      const before = node.getBoundingClientRect().top;
      send("pointerdown", 0);
      send("pointermove", 40);
      await expect.poll(() => node.getBoundingClientRect().top).toBeGreaterThan(before + 20);
      const size = node.offsetHeight;
      node.querySelector<HTMLElement>(".culmen-flow-canvas__title")!.style.marginBlockEnd = "2rem";
      expect(node.offsetHeight).toBeGreaterThan(size);
      await expect.poll(apart).toBeLessThan(1.5);
      send("pointerup", 40);
      await expect.poll(apart).toBeLessThan(1.5);
    });

    test("dragging from an output to an input connects them", async () => {
      const { dot, lines } = mount();
      await userEvent.dragAndDrop(dot("Send a reply", 1), dot("Tell the team"), {
        steps: 8,
      } as object);
      await expect.poll(lines).toBe(4);
    });

    test("pressing two ports connects them without dragging", async () => {
      const { dot, lines } = mount();
      await userEvent.click(dot("Send a reply", 1));
      await userEvent.click(dot("Tell the team"));
      await expect.poll(lines).toBe(4);
    });

    test("a line from a full output adds on its link", async () => {
      const { root, dot, says } = mount();
      await userEvent.dragAndDrop(dot("New ticket"), root, {
        steps: 8,
        targetPosition: { x: 300, y: 330 },
      } as object);
      await choose("Send an email");
      await expect.poll(() => says("New ticket")).toBe("Trigger; linked to Send an email");
    });

    test("a line dropped on the canvas asks what to add there", async () => {
      const { root, dot, labels, says } = mount();
      await userEvent.dragAndDrop(dot("Is it urgent?", 2), root, {
        steps: 8,
        targetPosition: { x: 500, y: 330 },
      } as object);
      await choose("Post a message");
      await expect.poll(labels).toHaveLength(5);
      expect(says("Post a message")).toContain("linked from Is it urgent?");
    });
  });

  describe.runIf(scripted)("FlowCanvas and its app", () => {
    test("a refused change leaves the flow as it was, twice in a row", async () => {
      const onFlowChange = watch().mockImplementation((_flow, details) => details.cancel());
      const { handle, button, labels, place } = mount({ onFlowChange });
      const before = place("New ticket");
      for (const calls of [1, 2]) {
        handle("New ticket").focus();
        await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
        await expect.poll(() => onFlowChange.mock.calls.length).toBe(calls);
        expect(place("New ticket")).toEqual(before);
      }
      await userEvent.keyboard("{Delete}");
      expect(labels()).toHaveLength(4);
      expect(button("Undo").getAttribute("aria-disabled")).toBe("true");
    });

    test("read only still reads and pans, and changes nothing", async () => {
      const onFlowChange = watch();
      const { root, handle, labels, place } = mount({ onFlowChange, readOnly: true });
      expect(root.querySelector(".culmen-flow-canvas__menu, .culmen-flow-canvas__add")).toBeNull();
      const apart = () => place("Is it urgent?").y - place("New ticket").y;
      expect(apart()).toBe(0);
      handle("New ticket").focus();
      await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}c{Delete}{ArrowRight}");
      expect(highlighted()).toBe("Is it urgent?");
      expect(apart()).toBe(0);
      expect(labels()).toHaveLength(4);
      expect(onFlowChange).not.toHaveBeenCalled();
    });
  });
}
