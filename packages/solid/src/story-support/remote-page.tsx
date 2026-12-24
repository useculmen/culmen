import { screenNodes, type ScreenBox, type ScreenInput, type ScreenNode } from "@culmen/core";
import type { JSX } from "@solidjs/web";
import { createSignal, For, onCleanup } from "solid-js";

const box = (x: number, y: number, width: number, height = 0.08): ScreenBox => ({
  x,
  y,
  width,
  height,
});

const depots = ["Antwerp", "Gdansk", "Valencia"];

const start = {
  part: "VX-2041",
  pieces: "",
  delivery: "Next week",
  express: false,
  open: false,
  placed: false,
  focused: "part",
};

const text = (id: string, name: string, place: ScreenBox): ScreenNode => ({
  id: `label-${id}`,
  role: "text",
  name,
  box: place,
});

const pageOf = (page: typeof start, tick: number): ScreenNode[] => [
  {
    id: "page",
    role: "region",
    name: "New order",
    children: [
      { id: "title", role: "heading", level: 1, name: "New order", box: box(0.04, 0.03, 0.5) },
      {
        id: "form",
        role: "form",
        name: "Order",
        children: [
          {
            id: "part",
            role: "textbox",
            name: "Part number",
            value: page.part,
            required: true,
            box: box(0.04, 0.18, 0.4),
          },
          {
            id: "pieces",
            role: "textbox",
            name: "Pieces",
            value: page.pieces,
            required: true,
            invalid: page.open && page.pieces === "",
            box: box(0.04, 0.34, 0.4),
          },
          {
            id: "delivery",
            role: "combobox",
            name: "Delivery",
            value: page.delivery,
            options: ["Tomorrow", "Next week", "Next month"],
            box: box(0.04, 0.5, 0.4),
          },
          {
            id: "express",
            role: "checkbox",
            name: "Call before delivery",
            checked: page.express,
            box: box(0.04, 0.64, 0.05),
          },
          { id: "send", role: "button", name: "Place order", box: box(0.04, 0.78, 0.3, 0.12) },
        ],
      },
      {
        id: "stock",
        role: "table",
        name: "Stock",
        children: [
          {
            id: "stock-head",
            role: "row",
            children: ["Depot", "Pieces"].map((name, index) => ({
              id: `stock-head-${index}`,
              role: "columnheader" as const,
              name,
              box: box(0.52 + index * 0.24, 0.18, 0.22),
            })),
          },
          ...depots.map((name, row) => ({
            id: `stock-${row}`,
            role: "row" as const,
            children: [name, `${400 + row * 35 + ((tick * 7) % 90)}`].map((value, index) => ({
              id: `stock-${row}-${index}`,
              role: index === 0 ? ("rowheader" as const) : ("cell" as const),
              name: value,
              box: box(0.52 + index * 0.24, 0.3 + row * 0.12, 0.22),
            })),
          })),
        ],
      },
      {
        id: "result",
        role: "alert",
        name: page.placed ? `Order placed for ${page.pieces} pieces` : "",
        box: box(0.4, 0.8, 0.56),
      },
    ],
  },
  ...(page.open
    ? [
        {
          id: "confirm",
          role: "dialog" as const,
          name: "Place this order?",
          children: [
            text("confirm", `${page.pieces || "No"} pieces of ${page.part}`, box(0.29, 0.4, 0.42)),
            {
              id: "confirm-yes",
              role: "button" as const,
              name: "Yes, place it",
              box: box(0.29, 0.54, 0.24, 0.12),
            },
            {
              id: "confirm-no",
              role: "button" as const,
              name: "Cancel",
              box: box(0.55, 0.54, 0.16, 0.12),
            },
          ],
        },
      ]
    : []),
];

export function createRemotePage() {
  const [page, setPage] = createSignal(start);
  const [tick, setTick] = createSignal(0);
  let timer: ReturnType<typeof setInterval> | undefined;
  onCleanup(() => clearInterval(timer));
  const patch = (change: Partial<typeof start>) => setPage((now) => ({ ...now, ...change }));
  const press = (id: string) => {
    if (id === "send") patch({ open: true, focused: "confirm-yes" });
    if (id === "confirm-yes") patch({ open: false, placed: true, focused: "send" });
    if (id === "confirm-no") patch({ open: false, focused: "send" });
  };
  return {
    tree: () => pageOf(page(), tick()),
    focused: () => page().focused,
    run: (isRunning: boolean) => {
      clearInterval(timer);
      if (isRunning) timer = setInterval(() => setTick((count) => count + 1), 500);
    },
    send: (input: ScreenInput) => {
      if (input.type === "focus") patch({ focused: input.id });
      if (input.type === "change") patch({ [input.id]: input.value });
      if (input.type === "check") patch({ [input.id]: input.checked });
      if (input.type === "press") press(input.id);
      if (input.type === "key" && input.key === "Enter") press("send");
      if (input.type === "key" && input.key === "Escape") press("confirm-no");
    },
  };
}

const fields = ["textbox", "combobox"];

const frame = (node: ScreenNode): JSX.CSSProperties => ({
  position: "absolute",
  "inset-block-start": `${node.box!.y * 100}%`,
  "inset-inline-start": `${node.box!.x * 100}%`,
  "inline-size": `${node.box!.width * 100}%`,
  "block-size": `${node.box!.height * 100}%`,
  "box-sizing": "border-box",
  display: "flex",
  "align-items": "center",
  "justify-content": node.role === "button" ? "center" : "start",
  "padding-inline": [...fields, "button"].includes(node.role) ? "0.4em" : "0",
  border: [...fields, "button", "checkbox"].includes(node.role)
    ? "1px solid var(--culmen-color-border-control)"
    : "0",
  "border-radius": "0.3em",
  "font-weight": ["heading", "columnheader", "button"].includes(node.role) ? "600" : "400",
  "white-space": "nowrap",
});

const drawn = (nodes: readonly ScreenNode[]) => screenNodes(nodes).filter(({ box: at }) => at);

const Drawn = (own: { nodes: readonly ScreenNode[] }) => (
  <For each={drawn(own.nodes)} keyed={(node) => node.id}>
    {(node) => (
      <>
        <div style={frame(node())}>
          {fields.includes(node().role)
            ? node().value
            : node().role === "checkbox"
              ? node().checked && "✓"
              : node().name}
        </div>
        {[...fields, "checkbox"].includes(node().role) && (
          <div
            style={{
              ...frame({
                ...node(),
                role: "text",
                box:
                  node().role === "checkbox"
                    ? { ...node().box!, x: node().box!.x + 0.07, width: 0.4 }
                    : { ...node().box!, y: node().box!.y - 0.07, height: 0.06 },
              }),
            }}
          >
            {node().name}
          </div>
        )}
      </>
    )}
  </For>
);

export function RemotePicture(props: { tree: readonly ScreenNode[] }) {
  const isOpen = () => props.tree.some(({ role }) => role === "dialog");
  return (
    <div
      style={{
        position: "relative",
        "block-size": "100%",
        overflow: "hidden",
        direction: "ltr",
        "container-type": "size",
      }}
    >
      <div style={{ "font-size": "max(0.5rem, 2.4cqw)" }}>
        <Drawn nodes={props.tree.filter(({ role }) => role !== "dialog")} />
        {isOpen() && (
          <div
            style={{
              position: "absolute",
              inset: "28% 26%",
              background: "var(--culmen-color-bg-surface)",
              border: "1px solid var(--culmen-color-border-control)",
              "border-radius": "0.5em",
              padding: "0.6em",
              "font-weight": "600",
            }}
          >
            Place this order?
          </div>
        )}
        <Drawn nodes={props.tree.filter(({ role }) => role === "dialog")} />
      </div>
    </div>
  );
}
