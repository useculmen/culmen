import "@culmen/css/flow-canvas.css";
import { describeFlowCanvas, flowFixture } from "@culmen/conformance/flow-canvas";
import { Profiler, StrictMode, type ReactNode } from "react";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { componentsDrawn } from "../story-support/drawn.ts";
import { mount, mountWith } from "../story-support/mount.tsx";
import { FlowCanvas } from "./flow-canvas.tsx";
import type { Flow, FlowNode, FlowView } from "./types.ts";

describeFlowCanvas(({ class: className, ...props }, container) =>
  mount(
    <FlowCanvas
      aria-label="Ticket workflow"
      kinds={flowFixture.kinds}
      defaultFlow={flowFixture.flow}
      {...props}
      className={className}
    />,
    container,
  ),
);

const { kinds } = flowFixture;

const item = () => document.querySelector<HTMLElement>('[role="menuitem"]');

const renderFlow = <V,>(first: V, view: (given: V) => ReactNode) => {
  const host = document.createElement("div");
  host.style.blockSize = "28rem";
  document.body.append(host);
  const { dispose, set } = mountWith(first, view, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  let shown = first;
  const change = (update: (now: V) => V) => {
    shown = update(shown);
    set(shown);
  };
  const node = (id: string) => host.querySelector<HTMLElement>(`[data-node="${id}"]`)!;
  const handle = (id: string) =>
    node(id).querySelector<HTMLElement>(".culmen-flow-canvas__handle")!;
  return { host, now: () => shown, set: (next: V) => change(() => next), change, node, handle };
};

test("a second change keeps the first one when the app stores changes late", async () => {
  const answers: Flow[] = [];
  const { now, set, handle } = renderFlow<Flow>(flowFixture.flow, (flow) => (
    <FlowCanvas kinds={kinds} flow={flow} onFlowChange={(next) => answers.push(next)} />
  ));
  for (const id of ["new", "new", "team"]) {
    handle(id).focus();
    await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
  }
  expect(answers).toHaveLength(3);
  for (const answer of answers) set(answer);
  expect(now().nodes.map(({ y }) => y)).toEqual([112, 80, 32, 160]);
});

test("a second change keeps the first one when other data arrives before it is stored", async () => {
  const onFlowChange = vi.fn<(flow: Flow) => void>();
  const { change, handle } = renderFlow<Flow>(flowFixture.flow, (flow) => (
    <FlowCanvas kinds={kinds} flow={flow} onFlowChange={onFlowChange as never} />
  ));
  handle("new").focus();
  await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
  change(({ nodes, links }) => ({
    nodes: nodes.map((node) => ({ ...node, label: `${node.label} (live)` })),
    links,
  }));
  handle("team").focus();
  await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}{Control>}z{/Control}");
  expect(onFlowChange).toHaveBeenCalledTimes(3);
  const [, second, undone] = onFlowChange.mock.calls.map(([next]) => next.nodes);
  expect(second!.map(({ y }) => y)).toEqual([96, 80, 32, 160]);
  expect(undone!.map(({ y }) => y)).toEqual([96, 80, 16, 160]);
  expect(undone!.every(({ label }) => label.endsWith("(live)"))).toBe(true);
});

test("a change that the app stored and then took back stays back", async () => {
  const { now, set, handle } = renderFlow<Flow>(flowFixture.flow, (flow) => (
    <FlowCanvas kinds={kinds} flow={flow} onFlowChange={(next) => set(next)} />
  ));
  handle("new").focus();
  await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
  set(structuredClone(flowFixture.flow));
  handle("team").focus();
  await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
  expect(now().nodes.map(({ y }) => y)).toEqual([80, 80, 32, 160]);
});

test("holding Delete removes one node", async () => {
  const { host, handle } = renderFlow(null, () => (
    <FlowCanvas kinds={kinds} defaultFlow={flowFixture.flow} />
  ));
  const count = host.querySelectorAll("[data-node]").length;
  handle("team").focus();
  await userEvent.keyboard("{Delete>4/}");
  await expect.poll(() => host.querySelectorAll("[data-node]").length).toBe(count - 1);
});

test("a move updates what a node shows in place, and no other node", async () => {
  const drawn = vi.fn<(id: string) => void>();
  const content = (shown: FlowNode) => {
    drawn(shown.id);
    return <span className="place">{`${shown.x}, ${shown.y}`}</span>;
  };
  const { set, handle, node } = renderFlow<Flow>(flowFixture.flow, (flow) => (
    <FlowCanvas kinds={kinds} flow={flow} onFlowChange={(next) => set(structuredClone(next))}>
      {content}
    </FlowCanvas>
  ));
  drawn.mockClear();
  const span = node("new").querySelector(".place");
  handle("new").focus();
  await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
  await expect.poll(() => node("new").textContent).toContain("0, 96");
  expect(node("new").querySelector(".place")).toBe(span);
  expect(drawn.mock.calls).toEqual([["new"]]);
});

test("a field on a node keeps its text and focus while a store changes the flow in place", async () => {
  const { host, change, node } = renderFlow<Flow>(flowFixture.flow, (flow) => (
    <FlowCanvas kinds={kinds} flow={flow}>
      {(shown) => <input className="note" aria-label={`Note for ${shown.id}`} />}
    </FlowCanvas>
  ));
  const note = () => node("team").querySelector<HTMLInputElement>(".note")!;
  await userEvent.click(note());
  await userEvent.keyboard("ab");
  change(({ nodes, links }) => ({
    nodes: nodes.with(2, { ...nodes[2]!, label: "Tell everyone", y: 32 }),
    links: links.slice(0, 2),
  }));
  await userEvent.keyboard("c{Backspace}d");
  expect(note().value).toBe("abd");
  expect(document.activeElement).toBe(note());
  expect(node("team").textContent).toContain("Tell everyone");
  expect(node("team").style.transform).toBe("translate(640px, 32px)");
  expect(host.querySelectorAll(".culmen-flow-canvas__line")).toHaveLength(2);
  change(({ nodes, links }) => ({ nodes: nodes.filter(({ id }) => id !== "reply"), links }));
  await Promise.resolve();
  expect(document.activeElement).toBe(note());
  change(() => ({ links: [], nodes: [] }));
  expect(host.textContent).toContain("Nothing here yet");
  await expect.poll(() => document.activeElement!.textContent).toBe("Add the first one");
});

test("typing in a field on a node changes the flow and nothing else", async () => {
  type Step = FlowNode & { note?: string };
  const onFlowChange = vi.fn<() => void>();
  const { host, now, change, node } = renderFlow<Flow<Step>>(flowFixture.flow, (flow) => (
    <FlowCanvas<Step> kinds={kinds} flow={flow} onFlowChange={onFlowChange}>
      {(shown) => (
        <input
          className="note"
          aria-label={`Note for ${shown.id}`}
          value={shown.note ?? ""}
          onInput={({ currentTarget: { value: note } }) =>
            change(({ nodes, links }) => ({
              nodes: nodes.map((step) => (step.id === shown.id ? { ...step, note } : step)),
              links,
            }))
          }
        />
      )}
    </FlowCanvas>
  ));
  const note = node("team").querySelector<HTMLInputElement>(".note")!;
  await userEvent.click(note);
  const transform = node("team").style.transform;
  await userEvent.keyboard(
    "cat 1+0{ArrowLeft}{Backspace}{Delete}{Control>}a{/Control}{Delete}cab ",
  );
  expect(note.value).toBe("cab ");
  expect(now().nodes[2]).toMatchObject({ note: "cab " });
  expect(document.activeElement).toBe(note);
  expect(node("team").querySelector(".note")).toBe(note);
  expect(node("team").style.transform).toBe(transform);
  expect(host.querySelectorAll("[data-node]")).toHaveLength(4);
  expect(onFlowChange).not.toHaveBeenCalled();
});

test("undo and redo work with the pointer and give no warning", async () => {
  const warn = vi.spyOn(console, "warn");
  onTestFinished(() => warn.mockRestore());
  const reasons: string[] = [];
  const { host, node, handle } = renderFlow(null, () => (
    <FlowCanvas
      kinds={kinds}
      defaultFlow={flowFixture.flow}
      onFlowChange={(_flow, { reason }) => reasons.push(reason)}
    />
  ));
  handle("new").focus();
  await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
  const moved = node("new").style.transform;
  await userEvent.click(host.querySelector('[aria-label^="Undo"]')!);
  expect(node("new").style.transform).not.toBe(moved);
  await userEvent.click(host.querySelector('[aria-label^="Redo"]')!);
  expect(node("new").style.transform).toBe(moved);
  expect(reasons.slice(1)).toEqual(["undo-press", "redo-press"]);
  expect(warn).not.toHaveBeenCalled();
});

test("createNode gives a new node the app's own settings", async () => {
  const onFlowChange = vi.fn<(flow: Flow) => void>();
  const { host, handle } = renderFlow(null, () => (
    <FlowCanvas
      kinds={kinds}
      createNode={(node) => ({ ...node, id: "own id", retries: 3 })}
      onFlowChange={onFlowChange as never}
    />
  ));
  await userEvent.click(host.querySelector(".culmen-flow-canvas__empty button")!);
  await expect.poll(item).not.toBeNull();
  await userEvent.click(item()!);
  await expect.poll(() => onFlowChange.mock.calls.length).toBe(1);
  expect(onFlowChange.mock.calls[0]![0].nodes[0]).toMatchObject({ kind: "trigger", retries: 3 });
  await expect.poll(() => document.activeElement).toBe(handle("own id"));
  const described = handle("own id").getAttribute("aria-describedby")!.split(" ");
  expect(described.map((id) => document.getElementById(id) !== null)).toEqual([true, true]);
});

test("a canvas that was hidden, or whose flow comes later, starts by showing its nodes", async () => {
  const { host, set, node } = renderFlow<Flow>({ nodes: [], links: [] }, (flow) => (
    <FlowCanvas kinds={kinds} flow={flow} />
  ));
  host.style.display = "none";
  set({
    nodes: flowFixture.flow.nodes.map((entry) => ({ ...entry, x: entry.x + 3000 })),
    links: [],
  });
  await new Promise((resolve) => requestAnimationFrame(resolve));
  host.style.display = "";
  const surface = host.querySelector(".culmen-flow-canvas__surface")!.getBoundingClientRect();
  const isShown = () => {
    const { left, right } = node("new").getBoundingClientRect();
    return left > surface.left && right < surface.right && right - left > 160;
  };
  await expect.poll(isShown).toBe(true);
});

const point = (type: string, x: number, y: number) =>
  new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    pointerId: 7,
    isPrimary: true,
    pointerType: "mouse",
    button: type === "pointermove" ? -1 : 0,
    buttons: type === "pointerup" ? 0 : 1,
    clientX: x,
    clientY: y,
  });

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

test("panning and zooming draw nothing again", async () => {
  const drawn = vi.fn<() => void>();
  const { host } = renderFlow(null, () => (
    <Profiler id="flow" onRender={drawn}>
      <FlowCanvas kinds={kinds} defaultFlow={flowFixture.flow} />
    </Profiler>
  ));
  await nextFrame();
  const world = host.querySelector<HTMLElement>(".culmen-flow-canvas__world")!;
  const surface = host.querySelector(".culmen-flow-canvas__surface")!;
  const { left, top } = surface.getBoundingClientRect();
  drawn.mockClear();
  const places = new Set([world.style.transform]);
  surface.dispatchEvent(point("pointerdown", left + 20, top + 300));
  for (const by of [20, 40, 60]) {
    surface.dispatchEvent(point("pointermove", left + 20 + by, top + 300 - by));
    await nextFrame();
    places.add(world.style.transform);
  }
  surface.dispatchEvent(point("pointerup", left + 80, top + 240));
  for (const ctrlKey of [false, true]) {
    surface.dispatchEvent(
      new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY: 40, ctrlKey }),
    );
    await nextFrame();
    places.add(world.style.transform);
  }
  expect(places.size).toBe(6);
  expect(drawn).not.toHaveBeenCalled();
});

test("an app that holds the view draws no node and no line again on a pan", async () => {
  const nodes = vi.fn<(id: string) => void>();
  const content = ({ id }: FlowNode) => {
    nodes(id);
    return id;
  };
  const { host, now, set } = renderFlow<FlowView>({ x: 0, y: 0, zoom: 1 }, (view) => (
    <FlowCanvas
      kinds={kinds}
      defaultFlow={flowFixture.flow}
      view={view}
      onViewChange={(next) => set(next)}
    >
      {content}
    </FlowCanvas>
  ));
  await nextFrame();
  nodes.mockClear();
  const surface = host.querySelector(".culmen-flow-canvas__surface")!;
  const world = host.querySelector<HTMLElement>(".culmen-flow-canvas__world")!;
  const down = () => new DOMMatrix(getComputedStyle(world).transform).f;
  const before = down();
  const drawn = await componentsDrawn(() =>
    surface.dispatchEvent(new WheelEvent("wheel", { bubbles: true, cancelable: true, deltaY: 40 })),
  );
  expect(now().y).toBe(-40);
  expect(down() - before).toBe(-40);
  expect(nodes).not.toHaveBeenCalled();
  expect(drawn).not.toContain("LinkParts");
  expect(drawn).not.toContain("NodeParts");
});

test("moving a node draws that node once, and no line, by pointer and by key", async () => {
  const commits = vi.fn<() => void>();
  const nodes = vi.fn<(id: string) => void>();
  const content = ({ id }: FlowNode) => {
    nodes(id);
    return id;
  };
  const { host, node, handle } = renderFlow(null, () => (
    <Profiler id="flow" onRender={commits}>
      <FlowCanvas kinds={kinds} defaultFlow={flowFixture.flow}>
        {content}
      </FlowCanvas>
    </Profiler>
  ));
  await nextFrame();
  const line = host.querySelector('[data-link="1"] .culmen-flow-canvas__line')!;
  const lineEnd = () => Number(line.getAttribute("d")!.split(" ").at(-1));
  const box = node("urgent").getBoundingClientRect();
  const port = node("urgent").querySelector("[data-port]")!.getBoundingClientRect();
  const scale = box.height / node("urgent").offsetHeight;
  const portAt = 80 + (port.top + port.height / 2 - box.top) / scale;
  const { x, y } = handle("urgent").getBoundingClientRect();
  handle("urgent").dispatchEvent(point("pointerdown", x + 5, y + 5));
  handle("urgent").dispatchEvent(point("pointermove", x + 5, y + 25));
  await expect.poll(lineEnd).toBeCloseTo(portAt + 20, 0);
  for (const mock of [commits, nodes]) mock.mockClear();
  for (const by of [40, 60, 80]) {
    handle("urgent").dispatchEvent(point("pointermove", x + 5, y + 5 + by));
    await expect.poll(lineEnd).toBeCloseTo(portAt + by, 0);
  }
  expect(commits).not.toHaveBeenCalled();
  const dropped = await componentsDrawn(() =>
    handle("urgent").dispatchEvent(point("pointerup", x + 5, y + 85)),
  );
  expect(dropped).not.toContain("LinkParts");
  await expect.poll(() => nodes.mock.calls).toEqual([["urgent"]]);
  nodes.mockClear();
  handle("team").focus();
  const pressed = await componentsDrawn(() =>
    userEvent.keyboard("{Alt>}{ArrowDown}{ArrowDown}{/Alt}"),
  );
  expect(node("team").style.transform).toBe("translate(640px, 48px)");
  expect(nodes.mock.calls).toEqual([["team"], ["team"]]);
  expect(pressed).not.toContain("LinkParts");
  expect(node("urgent").style.transform).toBe("translate(320px, 160px)");
});

test("closing the menu of a line dropped on the canvas goes back to its node", async () => {
  const { host, node, handle } = renderFlow(null, () => (
    <FlowCanvas kinds={kinds} defaultFlow={flowFixture.flow} />
  ));
  host.querySelector<HTMLElement>(".culmen-flow-canvas__add")!.focus();
  await userEvent.dragAndDrop(node("reply").querySelectorAll("[data-port]")[1]!, host, {
    steps: 8,
    targetPosition: { x: 500, y: 330 },
  } as object);
  await expect.poll(item).not.toBeNull();
  await userEvent.keyboard("{Escape}");
  await expect.poll(item).toBeNull();
  await expect.poll(() => document.activeElement).toBe(handle("reply"));
});

test("in StrictMode the first menu opens, and a change and its undo work", async () => {
  const { host, node, handle } = renderFlow(null, () => (
    <StrictMode>
      <FlowCanvas kinds={kinds} defaultFlow={flowFixture.flow} />
    </StrictMode>
  ));
  await userEvent.click(node("reply").querySelector(".culmen-flow-canvas__menu")!);
  await expect.poll(item).not.toBeNull();
  await userEvent.keyboard("{Escape}");
  await expect.poll(item).toBeNull();
  handle("new").focus();
  await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
  await expect.poll(() => node("new").style.transform).toBe("translate(0px, 96px)");
  await userEvent.click(host.querySelector('[aria-label^="Undo"]')!);
  await expect.poll(() => node("new").style.transform).toBe("translate(0px, 80px)");
});
