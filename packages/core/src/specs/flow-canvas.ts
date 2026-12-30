import { flowActions, flowData } from "../engines/canvas/contract.ts";
import { defineSpec } from "../spec.ts";

const icon = (paths: string, size = "sm", more = "") =>
  `<svg viewBox="0 0 24 24" class="culmen-icon${more}" data-size="${size}" aria-hidden="true"><g>${paths}</g></svg>`;

const dots = [3.25, 10.25, 17.25]
  .map(
    (x) =>
      `<path d="M${x} 12a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 1 0-3.5 0z" fill="var(--culmen-icon-peak,currentColor)" stroke="none"></path>`,
  )
  .join("");

const lens =
  '<path d="M3 10.25C3 14.25 6.25 17.5 10.25 17.5C14.25 17.5 17.5 14.25 17.5 10.25C17.5 6.25 14.25 3 10.25 3C6.25 3 3 6.25 3 10.25z"></path><path d="M15.5 15.5L20.9 20.9"></path>';

const plus = '<path d="M12 4L12 20M4 12L20 12"></path>';

const control = (label: string, paths: string, more = "") =>
  `<button class="culmen-button culmen-icon-button" type="button" data-variant="ghost" data-size="sm" aria-label="${label}"${more}><span class="culmen-button__label">${icon(paths)}</span></button>`;

const link = (id: string, d: string) =>
  `<g class="culmen-flow-canvas__link" data-link="${id}"><path class="culmen-flow-canvas__reach" d="${d}"></path><path class="culmen-flow-canvas__line" d="${d}"></path></g>`;

const port = (node: string, side: "input" | "output", id: string, label = "") =>
  `<span class="culmen-flow-canvas__port" data-side="${side}"><span class="culmen-flow-canvas__dot" data-port="[&quot;${side}&quot;,&quot;${node}&quot;,&quot;${id}&quot;]"></span>${label}</span>`;

const node = (
  id: string,
  label: string,
  {
    x,
    y,
    hint,
    ports,
    rows = false,
  }: { x: number; y: number; hint: string; ports: string; rows?: boolean },
) => {
  const tabindex = id === "new" ? 0 : -1;
  return `<li class="culmen-flow-canvas__node" data-node="${id}" style="transform:translate(${x}px,${y}px)"><div class="culmen-flow-canvas__title"><button class="culmen-flow-canvas__handle" type="button" tabindex="${tabindex}" aria-pressed="false" aria-describedby="flow-${id} flow-hint">${label}</button><button class="culmen-button culmen-icon-button culmen-flow-canvas__menu" type="button" tabindex="${tabindex}" data-variant="ghost" data-size="sm" aria-label="Actions for ${label}" aria-haspopup="menu" aria-expanded="false"><span class="culmen-button__label">${icon(dots)}</span></button></div><span class="culmen-flow-canvas__hint" id="flow-${id}">${hint}</span><div class="culmen-flow-canvas__ports" aria-hidden="true"${rows ? " data-rows" : ""}>${ports}</div></li>`;
};

const links =
  link("1", "M224 104C272 104 272 140 320 140") +
  link("2", "M544 140C592 140 592 40 640 40") +
  link("3", "M544 164C592 164 592 184 640 184");

const nodes =
  node("new", "New ticket", {
    x: 0,
    y: 80,
    hint: "Trigger; linked to Is it urgent?",
    ports: port("new", "output", "out"),
  }) +
  node("urgent", "Is it urgent?", {
    x: 320,
    y: 80,
    hint: "Check; linked from New ticket; linked to Tell the team by Yes and Send a reply by No",
    ports:
      port("urgent", "input", "in", "In") +
      port("urgent", "output", "yes", "Yes") +
      port("urgent", "output", "no", "No"),
    rows: true,
  }) +
  node("team", "Tell the team", {
    x: 640,
    y: 16,
    hint: "Post a message; linked from Is it urgent?",
    ports: port("team", "input", "in"),
  }) +
  node("reply", "Send a reply", {
    x: 640,
    y: 160,
    hint: "Send an email; linked from Is it urgent?",
    ports: port("reply", "input", "in") + port("reply", "output", "out"),
  });

const controls =
  control(
    "Undo",
    '<path d="M8.75 4.5L3.75 9.5L8.75 14.5M3.75 9.5L15 9.5C17.83 9.5 20.13 11.79 20.13 14.63C20.13 17.46 17.83 19.75 15 19.75L9 19.75"></path>',
    ' aria-disabled="true"',
  ) +
  control(
    "Redo",
    '<path d="M15.25 4.5L20.25 9.5L15.25 14.5M20.25 9.5L9 9.5C6.17 9.5 3.88 11.79 3.88 14.63C3.88 17.46 6.17 19.75 9 19.75L15 19.75"></path>',
    ' aria-disabled="true"',
  ) +
  control(
    "Zoom out",
    `${lens}<path d="M7.4 10.25h5.7" stroke="var(--culmen-icon-peak,currentColor)" pathLength="1"></path>`,
  ) +
  control(
    "Zoom in",
    `${lens}<path d="M10.25 7.4v5.7M7.4 10.25h5.7" stroke="var(--culmen-icon-peak,currentColor)"></path>`,
  ) +
  control(
    "Show everything",
    '<path d="M10 20.25L3.75 20.25L3.75 14M4.25 19.75L9.75 14.25"></path><path d="M14 3.75h6.25V10M19.75 4.25l-5.5 5.5" stroke="var(--culmen-icon-peak,currentColor)"></path>',
  );

export default defineSpec({
  name: "FlowCanvas",
  category: "data-display",
  status: "beta",
  since: "0.4",
  summary:
    "Nodes and the links between them on a canvas that pans and zooms, such as the steps of a workflow. People add, connect and move nodes by dragging, with the keyboard or from a menu.",
  behavior: [
    "The canvas fills its container, so give the container a height.",
    "kinds says which nodes people can add and which ports each has. An output connects to an input when the types of both allow it, neither is full and the link makes no loop, unless loops is set.",
    "Every way to edit makes one change, whose details say what was added, removed and changed. The app refuses it by calling cancel on the details, and otherwise stores it. The next change builds on it even before it is stored, for up to ten seconds, and also when other data arrives in between. The app keeps the ids of the nodes and links it stores.",
    "Undo and redo go through the changes made on the canvas, by people and by agents. Undoing keeps what the app or someone else changed since.",
    "Adding after an output that takes no more links puts the new node on its link, and makes room for it.",
    "A line dropped on the empty canvas asks what to add there. A press on a port starts a line without dragging, and a press on another ends it.",
    "createNode turns a new node into the app's own, for example with default settings.",
    "Dragging the empty canvas pans it, and with Shift selects nodes. The wheel pans, and zooms with Control or Command.",
    "The canvas starts by showing everything, or its first nodes when everything would be too small to read. Pass view or defaultView to choose another start.",
    "The menus load when they are first opened. The zoom and undo controls show while the pointer or the focus is in the canvas, and always on a touch screen.",
  ],
  parts: {
    root: { element: "div" },
    hint: { element: "span" },
    surface: { element: "div" },
    pane: { element: "div" },
    world: { element: "div" },
    links: { element: "svg" },
    link: { element: "g" },
    reach: { element: "path" },
    line: { element: "path" },
    "link-label": { element: "text" },
    loose: { element: "path" },
    nodes: { element: "ul" },
    node: { element: "li" },
    title: { element: "div" },
    icon: { element: "svg" },
    handle: { element: "button" },
    menu: { element: "button" },
    ports: { element: "div" },
    port: { element: "span" },
    dot: { element: "span" },
    content: { element: "div" },
    lasso: { element: "div" },
    empty: { element: "div" },
    "empty-text": { element: "p" },
    choosing: { element: "div" },
    controls: { element: "div" },
    add: { element: "button" },
    quiet: { element: "div" },
  },
  props: {
    readOnly: { type: "boolean", default: false },
    loops: { type: "boolean", default: false },
  },
  needsApp: true,
  data: { kinds: flowData.kinds },
  state: {
    flow: { type: "Flow", holds: "The nodes with their places, and the links between them" },
    selection: { type: "readonly string[]", holds: "The ids of the selected nodes" },
    view: { type: "FlowView", holds: "How far the canvas is moved and zoomed, as x, y and zoom" },
  },
  actions: flowActions,
  other: {
    createNode:
      "Turns a node the canvas is about to add into the app's own, such as with default settings",
  },
  markup: {
    html: `<div class="culmen-flow-canvas" role="group" aria-label="Ticket workflow"><span class="culmen-flow-canvas__hint" id="flow-hint">Arrow keys go to other nodes. Alt and an arrow key moves the node. C connects it, and Delete removes it.</span><div class="culmen-flow-canvas__surface"><div class="culmen-flow-canvas__pane"><div class="culmen-flow-canvas__world"><svg class="culmen-flow-canvas__links" aria-hidden="true">${links}</svg><ul class="culmen-flow-canvas__nodes" role="list">${nodes}</ul><svg class="culmen-flow-canvas__links" aria-hidden="true"><path class="culmen-flow-canvas__loose" d=""></path></svg></div></div><div class="culmen-flow-canvas__lasso" aria-hidden="true" style="display:none"></div></div><div class="culmen-flow-canvas__controls" role="group" aria-label="Canvas controls"><button class="culmen-button culmen-flow-canvas__add" type="button" data-variant="outline" data-size="sm" aria-haspopup="menu">${icon(plus, "md", " culmen-button__icon")}<span class="culmen-button__label">Add</span></button><div class="culmen-flow-canvas__quiet">${controls}</div></div></div>`,
    slots: {},
    attributes: { readOnly: "data-read-only" },
  },
  dataAttributes: [
    "data-read-only",
    "data-node",
    "data-link",
    "data-port",
    "data-side",
    "data-rows",
    "data-selected",
    "data-touched",
    "data-dragging",
    "data-connect",
    "data-panning",
  ],
  cssVars: [
    "--culmen-flow-canvas-bg",
    "--culmen-flow-canvas-dot",
    "--culmen-flow-canvas-node-size",
    "--culmen-flow-canvas-link",
  ],
  keyboard: {
    Tab: "move to the node last used, then to its menu button, then to the controls",
    "Arrow keys": "move to the nearest node in that direction, or choose a port while connecting",
    "Home and End": "go to the first or last node",
    "Enter or Space": "select the node, or connect to the chosen port",
    "Alt + Arrow keys": "move the selected nodes one step, or five with Shift",
    C: "start a link from the node",
    "Delete or Backspace": "remove the selected nodes and their links",
    "Control or Command + A": "select every node, or none",
    "Control or Command + Z": "undo, or redo with Shift",
    "+, - and 0": "zoom in, zoom out and go back to 100%",
    Escape: "stop connecting, or put a dragged node back",
  },
  a11y: {
    role: "group",
    wcag: [
      "1.3.1",
      "1.4.1",
      "1.4.3",
      "1.4.11",
      "2.1.1",
      "2.4.3",
      "2.4.7",
      "2.5.7",
      "2.5.8",
      "4.1.2",
      "4.1.3",
    ],
  },
  searchWords: [
    "node editor",
    "workflow editor",
    "flowchart",
    "graph editor",
    "diagram",
    "workflow builder",
  ],
  useWhen: [
    "Building or showing a process whose steps branch, such as a workflow or an agent's plan",
    "Things whose links matter as much as the things, such as services that depend on each other",
  ],
  doNotUseWhen: [
    "Steps in one line: use Stepper or Plan",
    "Work that moves between stages: use Board",
    "Parents and children only: use Tree",
  ],
});
