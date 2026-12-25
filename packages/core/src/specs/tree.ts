import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Tree",
  category: "data-display",
  status: "beta",
  since: "0.3",
  summary:
    "A hierarchy of items with branches that expand and collapse, with selection, optional checkboxes and full keyboard support.",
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
    value: {
      type: "string | string[] | null",
      holds: "The selected item, or the selected items in multiple mode",
    },
    expanded: { type: "string[]", holds: "The values of the expanded branches" },
    checked: { type: "string[]", holds: "The values of the checked items" },
  },
  other: {
    renderLabel: "Draws the label of each item of items; default its label",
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
  },
  a11y: { role: "tree", wcag: ["1.3.1", "1.4.1", "1.4.11", "2.1.1", "2.4.7", "4.1.2"] },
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
  ],
  doNotUseWhen: [
    "A flat list of options: use Select or a listbox",
    "Site navigation with one level of groups: use Sidebar",
    "Steps an agent works through: use Plan",
  ],
});
