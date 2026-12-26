import { whiteboardActions } from "../engines/whiteboard/actions.ts";
import { defineSpec } from "../spec.ts";

const lens =
  '<path d="M3 10.25C3 14.25 6.25 17.5 10.25 17.5C14.25 17.5 17.5 14.25 17.5 10.25C17.5 6.25 14.25 3 10.25 3C6.25 3 3 6.25 3 10.25z"></path><path d="M15.5 15.5L20.9 20.9"></path>';

const square =
  '<path d="M7.5 3.25h9a4.25 4.25 0 0 1 4.25 4.25v9a4.25 4.25 0 0 1-4.25 4.25h-9a4.25 4.25 0 0 1-4.25-4.25v-9a4.25 4.25 0 0 1 4.25-4.25z" fill="var(--culmen-icon-body,none)"></path>';

const button = (label: string, paths: string, more = "", part = "") =>
  `<button class="culmen-button culmen-icon-button${part}" type="button" data-variant="ghost" data-size="sm" aria-label="${label}"${more}><span class="culmen-button__label"><svg viewBox="0 0 24 24" class="culmen-icon" data-size="sm" aria-hidden="true"><g>${paths}</g></svg></span></button>`;

const tool = (id: string, label: string, paths: string) =>
  button(
    label,
    paths,
    ` data-tool="${id}" aria-pressed="${id === "select"}"`,
    " culmen-whiteboard__tool",
  );

const tools = [
  tool(
    "select",
    "Select",
    '<path d="M10.63 4.68A1.5 1.5 0 0 1 13.37 4.68L19.2 17.79A1.5 1.5 0 0 1 17.2 19.77L12.62 17.68A1.5 1.5 0 0 0 11.38 17.68L6.8 19.77A1.5 1.5 0 0 1 4.8 17.79z" stroke="var(--culmen-icon-peak,currentColor)"></path>',
  ),
  tool(
    "note",
    "Note",
    '<path d="M7 3.25h10A3.75 3.75 0 0 1 20.75 7v7.1a2 2 0 0 1-0.6 1.4l-4.65 4.65a2 2 0 0 1-1.4 0.6H7A3.75 3.75 0 0 1 3.25 17V7A3.75 3.75 0 0 1 7 3.25z" fill="var(--culmen-icon-body,none)"></path><path d="M8 8.5h8M8 12.75h3.75" stroke="var(--culmen-icon-peak,currentColor)" pathLength="1"></path>',
  ),
  tool(
    "text",
    "Text",
    '<path d="M4.75 19.5L12 4.25L19.25 19.5"></path><path d="M10.7 14.6h2.6" stroke="var(--culmen-icon-peak,currentColor)" pathLength="1"></path>',
  ),
  tool("rectangle", "Rectangle", square),
  tool(
    "ellipse",
    "Ellipse",
    '<path d="M2.75 12a9.25 9.25 0 1 0 18.5 0 9.25 9.25 0 1 0-18.5 0z" fill="var(--culmen-icon-body,none)"></path>',
  ),
  tool("diamond", "Diamond", square),
  tool("connector", "Connector", '<path d="M6 18L18 6M8.5 6L18 6L18 15.5"></path>'),
  tool(
    "pen",
    "Pen",
    '<path d="M13.75 20.75L20.75 20.75"></path><path d="M14.6 4.1a2.6 2.6 0 0 1 3.7 0l0.95 0.95a2.6 2.6 0 0 1 0 3.7L9.2 18.8a3 3 0 0 1-1.35 0.78l-3.4 0.82a1.1 1.1 0 0 1-1.33-1.33l0.82-3.4a3 3 0 0 1 0.78-1.35z" stroke="var(--culmen-icon-peak,currentColor)"></path>',
  ),
  tool(
    "frame",
    "Frame",
    '<path d="M7 2.75L7 3.92M7 10.02L7 14C7 15.66 8.34 17 10 17L13.98 17M20.08 17L21.25 17"></path><path d="M2.75 7H14a3 3 0 0 1 3 3v11.25" stroke="var(--culmen-icon-peak,currentColor)"></path>',
  ),
].join("");

const controls = [
  button(
    "Undo",
    '<path d="M8.75 4.5L3.75 9.5L8.75 14.5M3.75 9.5L15 9.5C17.83 9.5 20.13 11.79 20.13 14.63C20.13 17.46 17.83 19.75 15 19.75L9 19.75"></path>',
    ' aria-disabled="true"',
  ),
  button(
    "Redo",
    '<path d="M15.25 4.5L20.25 9.5L15.25 14.5M20.25 9.5L9 9.5C6.17 9.5 3.88 11.79 3.88 14.63C3.88 17.46 6.17 19.75 9 19.75L15 19.75"></path>',
    ' aria-disabled="true"',
  ),
  button(
    "Zoom out",
    `${lens}<path d="M7.4 10.25h5.7" stroke="var(--culmen-icon-peak,currentColor)" pathLength="1"></path>`,
  ),
  button(
    "Zoom in",
    `${lens}<path d="M10.25 7.4v5.7M7.4 10.25h5.7" stroke="var(--culmen-icon-peak,currentColor)"></path>`,
  ),
  button(
    "Show everything",
    '<path d="M10 20.25L3.75 20.25L3.75 14M4.25 19.75L9.75 14.25"></path><path d="M14 3.75h6.25V10M19.75 4.25l-5.5 5.5" stroke="var(--culmen-icon-peak,currentColor)"></path>',
  ),
].join("");

const drawn = [
  ["ideas", "Frame", "What went well", [0, 0, 440, 260], 14, 'data-kind="frame"'],
  [
    "beta",
    "Note",
    "The beta group found the import bug in a day",
    [24, 32, 184, 184],
    20,
    'data-kind="note" data-color="yellow"',
  ],
  [
    "docs",
    "Note",
    "Docs were ready first",
    [232, 32, 184, 184],
    24,
    'data-kind="note" data-color="green"',
  ],
  ["title", "Text", "Next release", [496, 0, 280, 32], 20, 'data-kind="text"'],
  [
    "plan",
    "Rectangle",
    "Plan",
    [496, 56, 160, 96],
    16,
    'data-kind="shape" data-form="rectangle" data-color="blue"',
  ],
  [
    "ready",
    "Diamond",
    "Ready?",
    [704, 24, 160, 160],
    16,
    'data-kind="shape" data-form="diamond" data-color="orange"',
  ],
  [
    "ship",
    "Ellipse",
    "Ship",
    [704, 200, 160, 80],
    16,
    'data-kind="shape" data-form="ellipse" data-color="teal"',
  ],
] as const;

const objects = drawn
  .map(([id, kind, text, [x, y, width, height], size, more], index) => {
    const label =
      kind === "Frame"
        ? `<span class="culmen-whiteboard__title" data-title="">${text}</span>`
        : `<span class="culmen-whiteboard__text">${text}</span>`;
    return `<div class="culmen-whiteboard__object" role="option" tabindex="${index === 0 ? 0 : -1}" aria-selected="false" aria-label="${kind}: ${text}" aria-posinset="${index + 1}" aria-setsize="${drawn.length}" data-object="${id}" ${more} style="transform:translate(${x}px,${y}px);width:${width}px;height:${height}px;z-index:${index + 1};font-size:${size}px">${label}</div>`;
  })
  .join("");

export default defineSpec({
  name: "Whiteboard",
  category: "data-display",
  status: "beta",
  since: "0.7",
  summary:
    "A board without edges that holds notes, text, shapes, frames and the connectors between them. People add, write, move and resize them by dragging, with the keyboard or from a menu.",
  behavior: [
    "The board fills its container, so give the container a height.",
    "An object has a place and a size in the units of the board, which are CSS pixels at 100%, and an order among the objects with the same parent. Keep the order as it is, because it says what is on top.",
    "A tool adds one object and gives the pointer back. A press on the board places it in its usual size, and a drag draws it. A tool chosen from the keyboard, or pressed twice, adds the object in the middle of what shows.",
    "An object dropped on a frame goes into it and moves with it, and one dropped outside leaves it. A new frame takes the objects it was drawn around.",
    "A connector joins two objects, or ends anywhere on the board. It starts and ends at the edge of an object and follows it when it moves. When the object is removed, the end stays where it was.",
    "The connector tool draws from one object to another. Without a drag it joins the two selected objects, or the one with focus to the next. The ends of a selected connector move by dragging or with the arrow keys.",
    "The pen draws until another tool is chosen, in one of the colors of the board and three thicknesses. A drawing is an object with a color, so people select, move, resize and remove it like the others. Give it a text to tell a screen reader what it shows, because without one it hears only that there is a drawing.",
    "Given uploadImage, people choose images with a tool, paste them or drop them on the board. Each shows faintly until its address is there, and joins the board only then. When that fails, the board says so and offers to try again.",
    "An image loads only from the address that resolveImage returns, because a pasted object can hold any address. Without one, or when it does not load, its description shows instead. Enter writes the description, which a screen reader hears. An image keeps its proportions when it is resized.",
    "kinds adds the app's own objects, such as a task card. A kind has a name, a size, a component that draws the object and an icon for its tool. The object keeps what the app needs in data. Define the component outside the one that renders the board, because a component made again on each render draws its objects anew.",
    "What the component of a kind draws is a picture, so nothing in it takes a press or the focus. A screen reader hears the kind, the text of the object and what describe returns, so describe says what it shows besides the text.",
    "Enter or a double click calls onOpen of the kind, and so does adding one. The app then shows its own dialog, and passes what the person entered to the change function it was given, which undo takes back.",
    "An object of a kind that the app does not have shows as a box with its text, and nothing of it is lost.",
    "When someone else changes a text while a person edits it, both edits stay, also when both add at the same place. When they replace the same words, the text of the person who finishes last stays, unless that person emptied it.",
    "whiteboardOutline from the whiteboard engine lists the objects for a Tree, with those in front first and the names that the board speaks. A frame is a branch, open lists the frames whose objects it gives, and keep the objects that stay listed when a branch is longer than most.",
    "A note and a shape make long text smaller, and grow when the smallest text still does not fit.",
    "While an object is dragged or resized, it lines up with the edges and middles of the objects in view. Hold Alt to place it freely.",
    "Every way to edit makes one change, whose details say what was added, removed and changed. The app refuses it by calling cancel on the details, and otherwise stores it. The next change builds on it even before it is stored, for up to ten seconds, and also when other data arrives in between.",
    "Copy, cut and paste use the clipboard of the computer, so objects go from one board to another. A frame brings what is in it, and a connector keeps the ends that were copied with it. A copy shows beside the first one, or in the middle when the first is out of view. Text from another app becomes a note.",
    "What is pasted is checked, and an object that is not valid is left out. The data of an app's own kind comes as it is, so the app checks it.",
    "Objects with the same group are selected, moved, changed and copied together. A double press or Enter selects one of them alone, and Escape goes back to the group. A group goes into a frame when its middle does, without the objects that do not touch that frame. It is only a mark on its objects, so each keeps its place in the order.",
    "Undo and redo go through the changes made on this board. Undoing keeps what the app or someone else changed since.",
    "Only the objects in view and near it are in the page, so a large board stays quick. The arrow keys reach the others too, and each object says its place among them all.",
    "When more than 400 objects are in view, the board paints them as one picture instead of an element for each, and goes back to elements when fewer than 300 are. Pressing, dragging and the keyboard work the same on the picture, and the object with focus is still an element, so a screen reader hears it.",
    "On the picture, an object of the app's own kind is a box with its text, because its component is not drawn there.",
    "Dragging the empty board pans it, and with Shift selects objects. The wheel pans, and zooms with Control or Command.",
    "The board starts by showing everything, or its first objects when everything would be too small to read. Pass view or defaultView to choose another start.",
    "Given people, the board shows where each of them points and what they have selected, with their name. A person who points nowhere has the name at the first object they selected. A screen reader hears who selected an object as part of its name, and not where people point.",
    "onPointerChange tells the app where the pointer is on the board, at most once a frame, and null when it leaves. Send it on with the selection, about 20 times a second. An agent can be one of the people too.",
    "offerWhiteboard from the whiteboard engine makes the actions of an agent for operator.offer: it reads, adds, changes and removes objects. The board changes at once, and each change waits in ChangeReview until a person keeps or undoes it. agentsOnBoard returns the agents whose changes wait, each with its objects selected, for people.",
    "The menu loads when it is first opened. The undo and zoom controls show while the pointer or the focus is in the board, and always on a touch screen.",
  ],
  parts: {
    root: { element: "div" },
    hint: { element: "span" },
    tools: { element: "div" },
    tool: { element: "button" },
    surface: { element: "div" },
    pane: { element: "div" },
    world: { element: "div" },
    picture: { element: "canvas" },
    inks: { element: "span" },
    ink: { element: "span" },
    objects: { element: "div" },
    object: { element: "div" },
    title: { element: "span" },
    drawing: { element: "svg" },
    reach: { element: "path" },
    line: { element: "path" },
    image: { element: "img" },
    coming: { element: "img" },
    notice: { element: "div" },
    people: { element: "div" },
    outlines: { element: "svg" },
    outline: { element: "path" },
    person: { element: "div" },
    arrow: { element: "svg" },
    "person-name": { element: "span" },
    text: { element: "span" },
    custom: { element: "div" },
    name: { element: "span" },
    editor: { element: "div" },
    writing: { element: "div" },
    measure: { element: "span" },
    field: { element: "textarea" },
    guides: { element: "svg" },
    guide: { element: "path" },
    "new-line": { element: "path" },
    "new-stroke": { element: "path" },
    pen: { element: "div" },
    "pen-choice": { element: "button" },
    new: { element: "div" },
    lasso: { element: "div" },
    selection: { element: "div" },
    handle: { element: "button" },
    end: { element: "button" },
    menu: { element: "button" },
    empty: { element: "div" },
    "empty-text": { element: "p" },
    controls: { element: "div" },
  },
  props: {
    readOnly: { type: "boolean", default: false },
  },
  needsApp: true,
  data: {},
  state: {
    board: {
      type: "WhiteboardContent<WhiteboardItem>",
      holds:
        "The objects of the board: notes, text, shapes, frames, connectors, drawings, images and those of the app's own kinds",
    },
    selection: { type: "readonly string[]", holds: "The ids of the selected objects" },
    view: {
      type: "WhiteboardView",
      holds: "How far the board is moved and zoomed, as x, y and zoom",
    },
    tool: { type: "WhiteboardTool", holds: "The tool that the next press on the board uses" },
  },
  actions: whiteboardActions,
  other: {
    resolveImage:
      "Returns the address to load an image from, or null to show only its description; without it no image loads",
    uploadImage:
      "Stores an image file that a person chooses, pastes or drops and returns its address; without it people cannot add images",
    people:
      "The other people on the board, without the one who looks at it. Each has a name, an id that no other has, such as one for each open tab, and perhaps a color, the place of the pointer and the ids of the selected objects. Without a color, the id gives one",
    onPointerChange:
      "Called with the place of the pointer on the board when it changes, and null when it leaves, a finger lifts or the board goes away",
    kinds:
      "The app's own kinds of objects. Each has a name, a size, a component that draws the object, and an icon for its tool",
  },
  markup: {
    html: `<div class="culmen-whiteboard" role="group" aria-label="Release retrospective"><span class="culmen-whiteboard__hint" id="whiteboard-hint">Arrow keys go to other objects. Space selects one and Enter edits it. Alt and an arrow key moves it, and Delete removes it.</span><div class="culmen-whiteboard__tools" role="group" aria-label="Tools">${tools}</div><div class="culmen-whiteboard__surface" data-tool="select"><div class="culmen-whiteboard__pane"><div class="culmen-whiteboard__world" style="transform:translate(72px,48px)"><div class="culmen-whiteboard__objects" role="listbox" aria-multiselectable="true" aria-label="Objects" aria-describedby="whiteboard-hint">${objects}</div></div></div><svg class="culmen-whiteboard__guides" aria-hidden="true"><path class="culmen-whiteboard__guide" d=""></path><path class="culmen-whiteboard__new-line" d=""></path><path class="culmen-whiteboard__new-stroke" d=""></path></svg><div class="culmen-whiteboard__new" aria-hidden="true" style="display:none"></div><div class="culmen-whiteboard__lasso" aria-hidden="true" style="display:none"></div></div><div class="culmen-whiteboard__controls" role="group" aria-label="Board controls">${controls}</div></div>`,
    slots: {},
    attributes: { readOnly: "data-read-only" },
  },
  dataAttributes: [
    "data-read-only",
    "data-object",
    "data-kind",
    "data-form",
    "data-color",
    "data-thickness",
    "data-pen",
    "data-pointing",
    "data-dropping",
    "data-title",
    "data-tool",
    "data-picture",
    "data-ink",
    "data-side",
    "data-end",
    "data-connectors",
    "data-editing",
    "data-touched",
    "data-dragging",
    "data-panning",
  ],
  cssVars: ["--culmen-whiteboard-bg", "--culmen-whiteboard-dot"],
  keyboard: {
    Tab: "move from the tools to the object last used, then to the handle and the menu of the selection, then to the controls",
    "Arrow keys":
      "move to the nearest object in that direction, resize from the handle, or join an end of a connector to the next object",
    "Home and End": "go to the first or last object",
    Space: "select the object, or leave it out",
    Enter:
      "edit the text of the object, or open one that the app draws. In a group, select the object alone first",
    F2: "edit the text of the object at once, also in a group",
    "Alt + Arrow keys":
      "move the selected objects 8 units, or 40 with Shift, or an end of a connector off its object",
    "] and [":
      "bring the selected objects forward or send them backward, or all the way with Shift",
    "Delete or Backspace": "remove the selected objects",
    "N, T, R, O, D and F": "add a note, text, a rectangle, an ellipse, a diamond or a frame",
    P: "draw with the pen, or stop drawing",
    I: "choose images to add, when the board takes them",
    C: "join the two selected objects, or the one with focus to the next",
    V: "go back to selecting",
    "Shift + F10": "open the menu of the selected objects",
    "Control or Command + A": "select every object, or none",
    "Control or Command + C, X and V":
      "copy or cut the selected objects or the one with focus, and paste",
    "Control or Command + D": "duplicate the selected objects",
    "Control or Command + G": "group the selected objects, or ungroup them with Shift",
    "Control or Command + Z": "undo, or redo with Shift",
    "+, - and 0": "zoom in, zoom out and go back to 100%",
    Escape:
      "finish the text, put a dragged object back, go back to the group, or clear the selection",
  },
  a11y: {
    role: "group",
    wcag: [
      "1.3.1",
      "1.4.1",
      "1.4.3",
      "1.4.11",
      "2.1.1",
      "2.1.4",
      "2.4.3",
      "2.4.7",
      "2.5.7",
      "2.5.8",
      "4.1.2",
      "4.1.3",
    ],
  },
  searchWords: ["canvas", "live cursors", "multiplayer", "sticky notes", "drawing board"],
  useWhen: [
    "Work that has no fixed layout, such as collecting ideas, a retrospective or a sketch of a system",
    "Several people or agents arranging things together in one space",
  ],
  doNotUseWhen: [
    "Steps that are linked and run: use FlowCanvas",
    "Work that moves between stages: use Board",
    "Text that is read from top to bottom: use DocumentEditor",
  ],
});
