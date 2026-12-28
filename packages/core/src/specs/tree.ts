import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Tree",
  category: "data-display",
  status: "beta",
  since: "0.3",
  summary:
    "A hierarchy of items with branches that expand and collapse, with selection, optional checkboxes and full keyboard support. People can move the items when the app allows it.",
  behavior: [
    "Items stay where they are until the app gives `onItemsChange`. Then people move them by dragging a row with a mouse or a pen, with Alt and an arrow key, or from a menu, which opens on a right click, on Shift with F10 and when a finger holds a row. Items that the app draws itself as children do not move.",
    "While a row is dragged, a line shows where the item lands and an outline shows the branch that takes it. Below the last row is the end of the top level. A closed branch opens when the pointer rests on it, and a drag near an edge scrolls. A finger always scrolls and never drags.",
    "Every move is one change, whose details name the item, its place before and after, and its neighbors. The app refuses it by calling cancel, and otherwise stores the items. moveTreeItem from @culmen/core/engines/reorder undoes it when it is given the item with `move.from`.",
    "The next move builds on the last one even before the app stores it, for up to ten seconds.",
    "`accepts` says whether an item may go into a branch, or to the top level when the branch is null. It is asked about each move, also of an item that stays in its branch. Without it, the top level and every enabled branch take items, and a leaf takes none. A disabled item does not move.",
    "An item takes everything in it along, and never goes into itself. A branch that loses its last item stays a branch.",
    "The focus stays on an item that a person moves, its new branch opens, and a screen reader hears where it is now. A move by the app takes no focus.",
    "With `loadChildren`, a branch whose items are not loaded takes nothing yet. Resting on it, or the first Alt with the right arrow, opens and loads it, and then it takes the item.",
  ],
  parts: {
    root: { element: "div" },
    item: { element: "div" },
    label: { element: "span" },
    indicator: { element: "span" },
    checkbox: { element: "span" },
    text: { element: "span" },
    group: { element: "div" },
  },
  props: {},
  state: {
    items: {
      type: "TreeItemData[]",
      holds: "The items, each with a value, a label and, for a branch, children",
    },
    value: {
      type: "string | string[] | null",
      holds: "The selected item, or the selected items in multiple mode",
    },
    expanded: { type: "string[]", holds: "The values of the expanded branches" },
    checked: { type: "string[]", holds: "The values of the checked items" },
  },
  other: {
    renderLabel: "Draws the label of each item of items; default its label",
    accepts:
      "Says whether an item may go into a branch, where null is the top level; default every branch that is not disabled",
  },
  markup: {
    html: '<div aria-label="Files" class="culmen-tree" role="tree"><div class="culmen-tree__item" role="treeitem" id="item-src" tabindex="-1" aria-labelledby="label-src" aria-level="1" aria-posinset="1" aria-setsize="3" aria-expanded="true" aria-selected="false" data-level="1" data-branch data-expanded style="--tree-level:1"><span class="culmen-tree__label" id="label-src" data-level="1" data-branch data-expanded><span class="culmen-tree__indicator" aria-hidden="true" data-level="1" data-branch data-expanded></span><span class="culmen-tree__text">src</span></span><div class="culmen-tree__group" role="group" id="group-src" data-open><div class="culmen-tree__item" role="treeitem" id="item-index" tabindex="0" aria-labelledby="label-index" aria-level="2" aria-posinset="1" aria-setsize="2" aria-selected="true" data-level="2" data-selected style="--tree-level:2"><span class="culmen-tree__label" id="label-index" data-level="2" data-selected><span class="culmen-tree__text">index.ts</span></span></div><div class="culmen-tree__item" role="treeitem" id="item-lib" tabindex="-1" aria-labelledby="label-lib" aria-level="2" aria-posinset="2" aria-setsize="2" aria-expanded="false" aria-selected="false" data-level="2" data-branch style="--tree-level:2"><span class="culmen-tree__label" id="label-lib" data-level="2" data-branch><span class="culmen-tree__indicator" aria-hidden="true" data-level="2" data-branch></span><span class="culmen-tree__text">lib</span></span></div></div></div><div class="culmen-tree__item" role="treeitem" id="item-readme" tabindex="-1" aria-labelledby="label-readme" aria-level="1" aria-posinset="2" aria-setsize="3" aria-selected="false" data-level="1" style="--tree-level:1"><span class="culmen-tree__label" id="label-readme" data-level="1"><span class="culmen-tree__text">README.md</span></span></div><div class="culmen-tree__item" role="treeitem" id="item-license" tabindex="-1" aria-labelledby="label-license" aria-level="1" aria-posinset="3" aria-setsize="3" aria-selected="false" aria-disabled="true" data-level="1" data-disabled style="--tree-level:1"><span class="culmen-tree__label" id="label-license" data-level="1" data-disabled><span class="culmen-tree__text">LICENSE</span></span></div></div>',
    slots: {},
    attributes: {},
  },
  dataAttributes: [
    "data-level",
    "data-branch",
    "data-expanded",
    "data-selected",
    "data-disabled",
    "data-checked",
    "data-indeterminate",
    "data-open",
    "data-item",
    "data-dragging",
    "data-drop",
  ],
  cssVars: [
    "--culmen-tree-indent",
    "--culmen-tree-row-height",
    "--culmen-tree-selected-bg",
    "--culmen-tree-selected-fg",
  ],
  keyboard: {
    ArrowDown: "focus the next visible item",
    ArrowUp: "focus the previous visible item",
    ArrowRight: "expand a branch, or enter its first child",
    ArrowLeft: "collapse a branch, or focus its parent",
    Home: "focus the first item",
    End: "focus the last visible item",
    Enter: "select the item and run its action",
    Space: "check the item when checkable, otherwise select it",
    "*": "expand sibling branches",
    Typing: "focus the next item whose label starts with that text",
    "Alt + Up / Down arrow": "move the item among its siblings, when items can move",
    "Alt + Right arrow":
      "move the item to the end of the branch above it, when items can move. Otherwise expand everything in the branch",
    "Alt + Left arrow":
      "move the item out, to the place after its branch, when items can move. Otherwise collapse everything in the branch",
    "Shift + F10": "open the menu of moves, when items can move",
    Escape: "put a dragged item back",
  },
  a11y: {
    role: "tree",
    wcag: ["1.3.1", "1.4.1", "1.4.11", "2.1.1", "2.4.3", "2.4.7", "2.5.7", "4.1.2", "4.1.3"],
  },
  searchWords: [
    "file browser",
    "tree view",
    "file tree",
    "file explorer",
    "folder tree",
    "nested list",
  ],
  useWhen: [
    "Browsing files, pages or categories that nest inside each other",
    "Picking items from a hierarchy, with checkboxes when a branch stands for everything in it",
    "Letting people arrange nested items, such as the pages of a site",
  ],
  doNotUseWhen: [
    "A flat list of options: use Select or a listbox",
    "A flat list that people put in order: use ReorderList",
    "Site navigation with one level of groups: use Sidebar",
    "Steps an agent works through: use Plan",
    "People and who they report to: use OrgChart",
  ],
});
