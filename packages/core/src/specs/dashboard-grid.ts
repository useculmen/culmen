import { dashboardActions, dashboardData } from "../engines/dashboard/contract.ts";
import { defineSpec } from "../spec.ts";

const icon = (paths: string) =>
  `<svg viewBox="0 0 24 24" class="culmen-icon" data-size="sm" aria-hidden="true"><g>${paths}</g></svg>`;

const dots = [3.25, 10.25, 17.25]
  .map(
    (x) =>
      `<path d="M${x} 12a1.75 1.75 0 1 0 3.5 0 1.75 1.75 0 1 0-3.5 0z" fill="var(--culmen-icon-peak,currentColor)" stroke="none"></path>`,
  )
  .join("");

const grip = [7.15, 13.65]
  .flatMap((x) =>
    [5.5, 12, 18.5].map(
      (y) =>
        `<path d="M${x} ${y}a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 1 0-3.2 0z" fill="var(--culmen-icon-peak,currentColor)" stroke="none"></path>`,
    ),
  )
  .join("");

const tile = (
  id: string,
  label: string,
  { x, y, width, height, top }: Record<"x" | "y" | "width" | "height" | "top", number>,
) =>
  `<li class="culmen-dashboard-grid__tile" data-tile="${id}" style="--culmen-dashboard-grid-x:${x};--culmen-dashboard-grid-y:${y};--culmen-dashboard-grid-width:${width};--culmen-dashboard-grid-height:${height};--culmen-dashboard-grid-top:${top}"><div class="culmen-dashboard-grid__header"><h3 class="culmen-dashboard-grid__title">${label}</h3><span class="culmen-dashboard-grid__grip" data-grip="">${icon(grip)}</span><button class="culmen-button culmen-icon-button culmen-dashboard-grid__menu" type="button" data-variant="ghost" data-size="sm" aria-label="Change ${label}" aria-describedby="dashboard-hint" aria-haspopup="menu" aria-expanded="false"><span class="culmen-button__label">${icon(dots)}</span></button></div><span class="culmen-dashboard-grid__corner" aria-hidden="true"></span></li>`;

const tiles =
  tile("visitors", "Visitors", { x: 0, y: 0, width: 4, height: 2, top: 0 }) +
  tile("orders", "Orders", { x: 4, y: 0, width: 4, height: 2, top: 2 }) +
  tile("refunds", "Refunds", { x: 8, y: 0, width: 4, height: 2, top: 4 }) +
  tile("sales", "Sales by month", { x: 0, y: 2, width: 12, height: 4, top: 6 });

export default defineSpec({
  name: "DashboardGrid",
  category: "data-display",
  status: "beta",
  since: "0.4",
  summary:
    "Tiles on a grid, such as charts, stats and tables, that people move and resize by dragging, with the keyboard or from a menu. In a narrow space it becomes one column.",
  behavior: [
    "Tiles never overlap, and gaps close upwards. A tile that moves or grows pushes the ones in its way down, or goes below one that stands mostly higher up, and the rest stay. A layout that breaks this, or a tile that is too wide, is put right when it is shown.",
    "There is one layout for every screen. When the space is narrower than 40rem, the tiles stand in one column in reading order, each as high as it is in the grid. The app does nothing for this, and it works before scripts load.",
    "Moving a tile up or down in one column moves it in the reading order of the grid too. Every tile keeps its width and height, those that come before the move stay where they are, and two tiles of the same size trade places. Resizing there changes the height only.",
    "Alt with the up or down arrow passes the tile above or below. Sideways the tile trades places with one that starts in the same row, and otherwise moves one column.",
    "Every way to edit makes one change, whose details name the tile, what was done and the tiles before it. returnTile from @culmen/core/engines/dashboard undoes it and keeps the changes made since. Storing the tiles before it undoes those too. The app refuses a change by calling cancel on the details, and otherwise stores it. The next change builds on it even before it is stored, for up to ten seconds, and also when other data arrives in between.",
    "To add a tile, put it in tiles. findTilePlace from @culmen/core/engines/dashboard gives the first free place for its size.",
    "A mouse drags a tile by its header. A finger drags it by the grip, and scrolls the page from anywhere else. A drag near the edge of the page scrolls it, and Escape puts the tile back. Tiles that change during a drag are taken into account, and a drag ends when its tile is gone.",
    "The content of a tile is drawn once and then updates in place, so a field in it keeps its text and focus. A Chart takes the size of its tile.",
    "The grip, the menu button and the corner show while the pointer or the focus is in the tile, and always on a touch screen. The menu loads when it is first opened.",
    "When a tile that has the focus is removed, the focus goes to the next one. A change by the app or an agent does not move it otherwise.",
  ],
  parts: {
    root: { element: "div" },
    hint: { element: "span" },
    grid: { element: "div" },
    landing: { element: "div" },
    tiles: { element: "ul" },
    tile: { element: "li" },
    header: { element: "div" },
    title: { element: "h3" },
    grip: { element: "span" },
    menu: { element: "button" },
    content: { element: "div" },
    corner: { element: "span" },
    empty: { element: "p" },
  },
  props: { readOnly: { type: "boolean", default: false } },
  needsApp: true,
  data: dashboardData,
  state: {
    tiles: {
      type: "readonly DashboardTile[]",
      holds: "The tiles, each with its place and size in cells of the grid",
    },
  },
  actions: dashboardActions,
  other: {
    headingLevel: "The heading level of each widget's title; default 3",
  },
  markup: {
    html: `<div class="culmen-dashboard-grid" role="group" aria-label="Shop"><span class="culmen-dashboard-grid__hint" id="dashboard-hint">Alt and an arrow key moves the tile. With Shift it makes the tile larger or smaller. Delete removes it.</span><div class="culmen-dashboard-grid__grid" style="--culmen-dashboard-grid-columns:12;--culmen-dashboard-grid-rows:6;--culmen-dashboard-grid-stacked-rows:10"><div class="culmen-dashboard-grid__landing" aria-hidden="true" style="display:none"></div><ul class="culmen-dashboard-grid__tiles" role="list">${tiles}</ul></div></div>`,
    slots: {},
    attributes: { readOnly: "data-read-only" },
  },
  dataAttributes: ["data-read-only", "data-tile", "data-grip", "data-dragging"],
  cssVars: ["--culmen-dashboard-grid-row", "--culmen-dashboard-grid-gap"],
  keyboard: {
    Tab: "move through the tiles in reading order, to the menu button of each and then its content",
    "Enter or Space": "open the menu of the tile",
    "Alt + Arrow keys": "move the tile",
    "Alt + Shift + Arrow keys": "make the tile wider, narrower, taller or shorter",
    "Delete or Backspace": "remove the tile",
    Escape: "put a dragged tile back",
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
  searchWords: ["widgets", "draggable tiles", "bento"],
  useWhen: [
    "An overview of charts, stats and tables that people arrange for themselves",
    "A set of tiles that an agent builds and a person then changes",
  ],
  doNotUseWhen: [
    "A fixed page of cards that nobody rearranges: use Grid",
    "Work that moves between stages: use Board",
    "Two or three areas whose sizes people share out: use SplitView",
  ],
});
