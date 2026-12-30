import { boardActions, boardData } from "../engines/board/contract.ts";
import { defineSpec } from "../spec.ts";

const dots =
  '<svg viewBox="0 0 24 24" class="culmen-icon" data-size="sm" aria-hidden="true"><g><path d="M3.25 12a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 1 0-3.5 0z" fill="var(--culmen-icon-peak,currentColor)" stroke="none"></path><path d="M10.25 12a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 1 0-3.5 0z" fill="var(--culmen-icon-peak,currentColor)" stroke="none"></path><path d="M17.25 12a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 1 0-3.5 0z" fill="var(--culmen-icon-peak,currentColor)" stroke="none"></path></g></svg>';

const card = (id: string, label: string, tabindex: 0 | -1 = -1) =>
  `<li class="culmen-board__card" data-card="${id}"><button class="culmen-board__handle" type="button" tabindex="${tabindex}" aria-describedby="board-hint">${label}</button><button class="culmen-button culmen-icon-button culmen-board__move" type="button" tabindex="${tabindex}" data-variant="ghost" data-size="sm" aria-label="Move ${label}" aria-haspopup="menu" aria-expanded="false"><span class="culmen-button__label">${dots}</span></button></li>`;

const column = (id: string, label: string, count: string, cards: string) =>
  `<section class="culmen-board__column" aria-labelledby="board-${id}"><div class="culmen-board__header"><h3 class="culmen-board__heading" id="board-${id}">${label}</h3><span class="culmen-board__count">${count}</span></div><ul class="culmen-board__cards" role="list" aria-labelledby="board-${id}">${cards}</ul>${cards ? "" : '<p class="culmen-board__empty">No cards</p>'}</section>`;

export default defineSpec({
  name: "Board",
  category: "data-display",
  status: "beta",
  since: "0.4",
  summary:
    "Cards in columns, such as tasks by status. People move a card by dragging it, with the keyboard or from its menu.",
  behavior: [
    "The menu button of a card shows when the pointer or the focus is on the card, or while its menu is open. On a touch screen it always shows",
    "Every way to move a card makes one change, which says where the card came from, where it went and which cards it is between. The app can refuse it",
    "A column's limit is a guide. A card can still go in, and the column then says that it is over the limit. To close a column to a card, use accepts",
    "A finger scrolls the board instead of dragging a card, so on a touch screen a card moves from its menu",
    "The menu loads when it is first opened",
    "Several people and agents can move cards on one board at the same time. Give each card an order with orderCards, keep the cards in shared records, such as yjsRecords from @culmen/core/adapters/yjs, and write each move with movePatches. Two moves of different cards both stay. When two people move the same card, it goes to one of the two places on every screen",
    'createRecordSteps from @culmen/core/engines/together keeps the person\'s own changes to shared records, so an app\'s Undo button takes back only those. Set its together option to [["column", "order"]], so a card goes back to its whole place. A field that someone else changed since keeps its new value',
    "When the app or another person removes the card with the focus, the focus goes to the next card in the column, or else to the one before it",
    "Given people, each card shows the names of the others who are on it, and tells them which card this person is on: the one with the focus, or else the current one",
    "The board has two tab stops. A link or button that an app puts on a card adds its own",
  ],
  parts: {
    root: { element: "div" },
    hint: { element: "span" },
    column: { element: "section" },
    header: { element: "div" },
    heading: { element: "h3" },
    count: { element: "span" },
    cards: { element: "ul" },
    card: { element: "li" },
    handle: { element: "button" },
    move: { element: "button" },
    content: { element: "div" },
    people: { element: "div" },
    person: { element: "span" },
    empty: { element: "p" },
  },
  props: {},
  data: boardData,
  state: {
    cards: {
      type: "readonly BoardCard[]",
      holds: "The cards of every column, each with the id of the column that holds it",
    },
  },
  actions: boardActions,
  other: {
    accepts:
      "Whether a card may move to a column, by dragging or from its menu; default every column",
    cardHref: "Returns the address of a card, which makes its title a link",
    onCardPress: "Runs with the card and the click event when its title is pressed",
    people:
      "Who else is on the board and on which card, such as yjsPeople of @culmen/core/adapters/yjs",
    current: "The id of the card to mark as current, such as the one that is open",
    headingLevel: "The heading level of each column's name; default 3",
  },
  markup: {
    html: `<div class="culmen-board" role="group" aria-label="Launch plan"><span class="culmen-board__hint" id="board-hint">Press Space to pick up the card, the arrow keys to move it, Space to drop it and Escape to put it back.</span>${column("todo", "To do", "2 cards", card("copy", "Write the email", 0) + card("photos", "Choose photos"))}${column("doing", "In progress", "1 of 1", card("page", "Build the page"))}${column("review", "In review", "0 cards", "")}${column("done", "Done", "1 card", card("name", "Pick a name"))}</div>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-moving", "data-dragging", "data-over", "data-card"],
  cssVars: [
    "--culmen-board-column-size",
    "--culmen-board-gap",
    "--culmen-board-column-bg",
    "--culmen-board-person",
  ],
  keyboard: {
    Tab: "move to the card last used, then to its menu button, then past the board",
    "Arrow keys": "move between cards, or move the card that is picked up",
    "Home and End": "go to the first or last card of the column, or move the picked up card there",
    Space: "pick up the card, or drop it",
    Enter: "open the card when it opens something, and otherwise pick it up or drop it",
    Escape: "put the picked up card back",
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
  searchWords: ["kanban", "trello", "swimlanes"],
  useWhen: [
    "Work that goes through a few stages, where people want to see what is in each stage and move it on",
    "Records that a person sorts by hand into groups, in an order that matters",
  ],
  doNotUseWhen: [
    "Comparing or sorting records by several fields: use DataTable",
    "One list whose stages do not matter: use LinkList",
    "Showing the steps of one process: use Stepper",
  ],
});
