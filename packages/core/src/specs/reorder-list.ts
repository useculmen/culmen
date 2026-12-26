import { reorderListActions, reorderListData } from "../engines/reorder/contract.ts";
import { defineSpec } from "../spec.ts";

const grip = [7.15, 13.65]
  .flatMap((x) =>
    [5.5, 12, 18.5].map(
      (y) =>
        `<path d="M${x} ${y}a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z" fill="var(--culmen-icon-peak,currentColor)" stroke="none"></path>`,
    ),
  )
  .join("");

const item = (id: string, label: string) =>
  `<li class="culmen-reorder-list__item" data-item="${id}"><button class="culmen-button culmen-icon-button culmen-reorder-list__handle" type="button" data-variant="ghost" data-size="sm" aria-label="Move ${label}" aria-describedby="reorder-hint" aria-haspopup="menu" aria-expanded="false"><span class="culmen-button__label"><svg viewBox="0 0 24 24" class="culmen-icon" data-size="sm" aria-hidden="true"><g>${grip}</g></svg></span></button><div class="culmen-reorder-list__content">${label}</div></li>`;

export default defineSpec({
  name: "ReorderList",
  category: "data-display",
  status: "beta",
  since: "0.7",
  summary:
    "A list whose rows people put in their own order, by dragging, with the keyboard or from a menu. A row can hold anything, such as form fields.",
  behavior: [
    "Each row starts with a handle. Dragging the handle moves the row, with a mouse or a finger, and pressing it opens a menu of moves. A finger scrolls the page from anywhere else, and a press in the row stays with what is in it.",
    "While a row is dragged, a copy follows the pointer and the row itself shows where it will land. A drag near the edge of the page scrolls it, and Escape puts the row back.",
    "The focus stays on the handle after a move, so the same keys move the row again.",
    "Every move is one change, whose details name the item, its place before and after, and its neighbors. moveItem from @culmen/core/engines/reorder undoes it when it is given the item with `move.from` as its index.",
    "The app refuses a move by calling cancel on the details, and otherwise stores the items. The next move builds on it even before it is stored, for up to ten seconds.",
    "What `children` draws for a row belongs to the id of its item. It moves with the row, so a field in it keeps its text and the focus. Give each item an id that does not come from its place.",
    "Without `children`, a row shows the label of its item. The label also names the row in the handle and in what a screen reader says.",
    "All rows are drawn, so use it for lists of hundreds of rows and not of thousands.",
  ],
  parts: {
    root: { element: "div" },
    hint: { element: "span" },
    items: { element: "ul" },
    item: { element: "li" },
    handle: { element: "button" },
    content: { element: "div" },
  },
  props: { readOnly: { type: "boolean", default: false } },
  needsApp: true,
  data: reorderListData,
  state: {
    items: {
      type: "readonly ReorderListItem[]",
      holds: "The items, in the order people gave them",
    },
  },
  actions: reorderListActions,
  markup: {
    html: `<div class="culmen-reorder-list" role="group" aria-label="Stops"><span class="culmen-reorder-list__hint" id="reorder-hint">Alt with the up or down arrow moves the item. Enter opens a menu.</span><ul class="culmen-reorder-list__items" role="list">${item("lisbon", "Lisbon")}${item("porto", "Porto")}${item("braga", "Braga")}</ul></div>`,
    slots: {},
    attributes: { readOnly: "data-read-only" },
  },
  dataAttributes: ["data-read-only", "data-item", "data-dragging"],
  cssVars: ["--culmen-reorder-list-gap"],
  keyboard: {
    Tab: "go to the handle of each row, and then to the controls in that row",
    "Enter or Space": "open the menu of the row, from its handle",
    "Alt + Up / Down arrow": "move the row one place, from its handle",
    Escape: "put a dragged row back",
  },
  a11y: {
    role: "group",
    wcag: [
      "1.3.1",
      "1.3.2",
      "1.4.3",
      "1.4.10",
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
  searchWords: ["sortable list", "drag and drop list", "rearrange", "ranking"],
  useWhen: [
    "Things whose order matters and that people arrange, such as the steps of a plan, the stops of a trip or a list of priorities",
    "Rows of form fields that people put in order",
  ],
  doNotUseWhen: [
    "Work that moves between stages: use Board",
    "Tiles of different sizes: use DashboardGrid",
    "Columns that people sort by: use DataTable",
    "Rows that nobody rearranges: use a plain list, or VirtualList when there are thousands",
  ],
});
