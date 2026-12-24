import type { ScreenBox, ScreenInput, ScreenNode } from "@culmen/core";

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

export interface RemotePageView {
  tree: readonly ScreenNode[];
  focused: string;
}

export function createRemotePage() {
  const listeners = new Set<() => void>();
  let page = start;
  let tick = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  const read = (): RemotePageView => ({ tree: pageOf(page, tick), focused: page.focused });
  let view = read();
  const tell = () => {
    view = read();
    for (const listener of listeners) listener();
  };
  const patch = (change: Partial<typeof start>) => {
    page = { ...page, ...change };
    tell();
  };
  const press = (id: string) => {
    if (id === "send") patch({ open: true, focused: "confirm-yes" });
    if (id === "confirm-yes") patch({ open: false, placed: true, focused: "send" });
    if (id === "confirm-no") patch({ open: false, focused: "send" });
  };
  return {
    view: () => view,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    run: (isRunning: boolean) => {
      clearInterval(timer);
      if (isRunning)
        timer = setInterval(() => {
          tick += 1;
          tell();
        }, 500);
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
