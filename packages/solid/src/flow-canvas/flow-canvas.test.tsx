import "@culmen/css/flow-canvas.css";
import { describeFlowCanvas, flowFixture } from "@culmen/conformance/flow-canvas";
import { render, type JSX } from "@solidjs/web";
import { createMemo, createSignal, createStore, flush, untrack } from "solid-js";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { FlowCanvas, type Flow, type FlowNode } from "./flow-canvas.tsx";

describeFlowCanvas((props, container) => {
  const dispose = render(
    () => (
      <FlowCanvas
        aria-label="Ticket workflow"
        kinds={flowFixture.kinds}
        defaultFlow={flowFixture.flow}
        {...props}
      />
    ),
    container,
  );
  flush();
  return dispose;
});

const { kinds } = flowFixture;

const item = () => document.querySelector<HTMLElement>('[role="menuitem"]');

const renderFlow = (content: () => JSX.Element) => {
  const host = document.createElement("div");
  host.style.blockSize = "28rem";
  document.body.append(host);
  const dispose = render(content, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  const node = (id: string) => host.querySelector<HTMLElement>(`[data-node="${id}"]`)!;
  const handle = (id: string) =>
    node(id).querySelector<HTMLElement>(".culmen-flow-canvas__handle")!;
  return { host, node, handle };
};

test("a second change keeps the first one when the app stores changes late", async () => {
  const [flow, setFlow] = createSignal<Flow>(flowFixture.flow);
  const answers: (() => void)[] = [];
  const { handle } = renderFlow(() => (
    <FlowCanvas
      kinds={kinds}
      flow={flow()}
      onFlowChange={(next) => answers.push(() => setFlow(next))}
    />
  ));
  for (const id of ["new", "new", "team"]) {
    handle(id).focus();
    await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
  }
  expect(answers).toHaveLength(3);
  for (const answer of answers) answer();
  flush();
  expect(untrack(flow).nodes.map(({ y }) => y)).toEqual([112, 80, 32, 160]);
});

test("a second change keeps the first one when other data arrives before it is stored", async () => {
  const [flow, setFlow] = createSignal<Flow>(flowFixture.flow);
  const onFlowChange = vi.fn<(flow: Flow) => void>();
  const { handle } = renderFlow(() => (
    <FlowCanvas kinds={kinds} flow={flow()} onFlowChange={onFlowChange as never} />
  ));
  handle("new").focus();
  await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
  setFlow(({ nodes, links }) => ({
    nodes: nodes.map((node) => ({ ...node, label: `${node.label} (live)` })),
    links,
  }));
  flush();
  handle("team").focus();
  await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}{Control>}z{/Control}");
  expect(onFlowChange).toHaveBeenCalledTimes(3);
  const [, second, undone] = onFlowChange.mock.calls.map(([next]) => next.nodes);
  expect(second!.map(({ y }) => y)).toEqual([96, 80, 32, 160]);
  expect(undone!.map(({ y }) => y)).toEqual([96, 80, 16, 160]);
  expect(undone!.every(({ label }) => label.endsWith("(live)"))).toBe(true);
});

test("a change that the app stored and then took back stays back", async () => {
  const [flow, setFlow] = createSignal<Flow>(flowFixture.flow);
  const { handle } = renderFlow(() => (
    <FlowCanvas kinds={kinds} flow={flow()} onFlowChange={(next) => setFlow(next)} />
  ));
  handle("new").focus();
  await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
  setFlow(structuredClone(flowFixture.flow));
  flush();
  handle("team").focus();
  await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
  flush();
  expect(untrack(flow).nodes.map(({ y }) => y)).toEqual([80, 80, 32, 160]);
});

test("holding Delete removes one node", async () => {
  const { host, handle } = renderFlow(() => (
    <FlowCanvas kinds={kinds} defaultFlow={flowFixture.flow} />
  ));
  const count = host.querySelectorAll("[data-node]").length;
  handle("team").focus();
  await userEvent.keyboard("{Delete>4/}");
  await expect.poll(() => host.querySelectorAll("[data-node]").length).toBe(count - 1);
});

test("a move updates what a node shows in place, and no other node", async () => {
  const [flow, setFlow] = createSignal<Flow>(flowFixture.flow);
  const drawn = vi.fn<(id: string) => void>();
  const { handle, node } = renderFlow(() => (
    <FlowCanvas kinds={kinds} flow={flow()} onFlowChange={(next) => setFlow(structuredClone(next))}>
      {(shown) => {
        const text = createMemo(() => {
          drawn(shown.id);
          return `${shown.x}, ${shown.y}`;
        });
        return <span class="place">{text()}</span>;
      }}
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
  const [flow, setFlow] = createStore<Flow>(structuredClone(flowFixture.flow));
  const { host, node } = renderFlow(() => (
    <FlowCanvas kinds={kinds} flow={flow}>
      {(shown) => <input class="note" aria-label={`Note for ${shown.id}`} />}
    </FlowCanvas>
  ));
  const note = () => node("team").querySelector<HTMLInputElement>(".note")!;
  await userEvent.click(note());
  await userEvent.keyboard("ab");
  setFlow((draft) => {
    draft.nodes[2]!.label = "Tell everyone";
    draft.nodes[2]!.y = 32;
    draft.links = draft.links.slice(0, 2);
  });
  flush();
  await userEvent.keyboard("c{Backspace}d");
  expect(note().value).toBe("abd");
  expect(document.activeElement).toBe(note());
  expect(node("team").textContent).toContain("Tell everyone");
  expect(node("team").style.transform).toBe("translate(640px, 32px)");
  expect(host.querySelectorAll(".culmen-flow-canvas__line")).toHaveLength(2);
  setFlow((draft) => {
    draft.nodes = draft.nodes.filter(({ id }) => id !== "reply");
  });
  flush();
  await Promise.resolve();
  expect(document.activeElement).toBe(note());
  setFlow((draft) => {
    draft.links = [];
    draft.nodes = [];
  });
  flush();
  expect(host.textContent).toContain("Nothing here yet");
  await expect.poll(() => document.activeElement!.textContent).toBe("Add the first one");
});

test("typing in a field on a node changes the flow and nothing else", async () => {
  type Step = FlowNode & { note?: string };
  const [flow, setFlow] = createSignal<Flow<Step>>(flowFixture.flow);
  const onFlowChange = vi.fn<() => void>();
  const { host, node } = renderFlow(() => (
    <FlowCanvas<Step> kinds={kinds} flow={flow()} onFlowChange={onFlowChange}>
      {(shown) => (
        <input
          class="note"
          aria-label={`Note for ${shown.id}`}
          value={shown.note ?? ""}
          onInput={({ currentTarget: { value: note } }) =>
            setFlow(({ nodes, links }) => ({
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
  flush();
  expect(note.value).toBe("cab ");
  expect(untrack(flow).nodes[2]).toMatchObject({ note: "cab " });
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
  const { host, node, handle } = renderFlow(() => (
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
  const { host, handle } = renderFlow(() => (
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
  const [flow, setFlow] = createSignal<Flow>({ nodes: [], links: [] });
  const { host, node } = renderFlow(() => <FlowCanvas kinds={kinds} flow={flow()} />);
  host.style.display = "none";
  setFlow({
    nodes: flowFixture.flow.nodes.map((entry) => ({ ...entry, x: entry.x + 3000 })),
    links: [],
  });
  flush();
  await new Promise((resolve) => requestAnimationFrame(resolve));
  host.style.display = "";
  const surface = host.querySelector(".culmen-flow-canvas__surface")!.getBoundingClientRect();
  const isShown = () => {
    const { left, right } = node("new").getBoundingClientRect();
    return left > surface.left && right < surface.right && right - left > 160;
  };
  await expect.poll(isShown).toBe(true);
});

test("closing the menu of a line dropped on the canvas goes back to its node", async () => {
  const { host, node, handle } = renderFlow(() => (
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
