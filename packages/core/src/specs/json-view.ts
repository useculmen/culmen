import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "JsonView",
  category: "data-display",
  status: "beta",
  since: "0.7",
  summary:
    "Shows a JSON value as a tree that people open one branch at a time, with a button that copies all of it.",
  behavior: [
    "The entries of the value show at once and their branches are closed, so a large value opens quickly. A branch is read when a person opens it. Alt with the right arrow opens one level.",
    "A branch shows its first 200 entries and then a line that says how many are not shown. A text shows its first 500 characters and says how many are left. The copy holds everything, and is written when a person presses the button.",
    "`expanded` holds the JSON Pointers of the open branches, such as `/lines/0`. A slash in a key is written `~1` and a tilde `~0`.",
    "Characters that do not show, such as a line break or one that turns text around, are written as in JSON, such as `\\n` and `\\u202e`.",
    "What JSON has no form for, such as `undefined`, `NaN`, a BigInt or an object that holds itself, shows as it is and is copied the same way, so the copy never hides it behind a `null`. An object with a `toJSON` method, such as a date, shows what that gives. An error shows as its name and message, a map or a set as its size, and a date that is none as `Invalid Date`. An entry whose getter or `toJSON` throws shows that error in its place.",
    "The value never changes here. The app passes a new one, and the branches that are still there stay open.",
  ],
  parts: {
    root: { element: "div" },
    header: { element: "div" },
    summary: { element: "span" },
    tree: { element: "div" },
    entry: { element: "span" },
    key: { element: "span" },
    value: { element: "span" },
    note: { element: "span" },
  },
  props: {},
  state: {
    expanded: { type: "string[]", holds: "The JSON Pointers of the open branches", view: true },
  },
  other: {
    value: "The JSON value to show, such as an object or an array",
  },
  markup: {
    html: '<div class="culmen-json-view"><div class="culmen-json-view__header"><span class="culmen-json-view__summary">4 keys</span><button aria-label="Copy JSON" type="button" class="culmen-button culmen-icon-button culmen-copy-button" data-variant="ghost" data-size="sm"><span class="culmen-button__label"><svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#copy"></use></svg></span></button></div><div aria-label="Person" class="culmen-tree culmen-json-view__tree" role="tree"><div class="culmen-tree__item" role="treeitem" id="item-name" tabindex="0" aria-labelledby="label-name" aria-level="1" aria-posinset="1" aria-setsize="4" data-level="1" style="--tree-level:1"><span class="culmen-tree__label" id="label-name" data-level="1"><span class="culmen-tree__text"><span class="culmen-json-view__entry" data-kind="string"><span class="culmen-json-view__key" translate="no">name</span>: <span class="culmen-json-view__value" translate="no">"Ada"</span></span></span></span></div><div class="culmen-tree__item" role="treeitem" id="item-tags" tabindex="-1" aria-labelledby="label-tags" aria-level="1" aria-posinset="2" aria-setsize="4" aria-expanded="true" data-level="1" data-branch data-expanded style="--tree-level:1"><span class="culmen-tree__label" id="label-tags" data-level="1" data-branch data-expanded><span class="culmen-tree__indicator" aria-hidden="true" data-level="1" data-branch data-expanded></span><span class="culmen-tree__text"><span class="culmen-json-view__entry" data-kind="array"><span class="culmen-json-view__key" translate="no">tags</span>: <span class="culmen-json-view__value">1 item</span></span></span></span><div class="culmen-tree__group" role="group" id="group-tags" data-open><div class="culmen-tree__item" role="treeitem" id="item-tags-0" tabindex="-1" aria-labelledby="label-tags-0" aria-level="2" aria-posinset="1" aria-setsize="1" data-level="2" style="--tree-level:2"><span class="culmen-tree__label" id="label-tags-0" data-level="2"><span class="culmen-tree__text"><span class="culmen-json-view__entry" data-kind="string"><span class="culmen-json-view__key" translate="no">0</span>: <span class="culmen-json-view__value" translate="no">"admin"</span></span></span></span></div></div></div><div class="culmen-tree__item" role="treeitem" id="item-age" tabindex="-1" aria-labelledby="label-age" aria-level="1" aria-posinset="3" aria-setsize="4" data-level="1" style="--tree-level:1"><span class="culmen-tree__label" id="label-age" data-level="1"><span class="culmen-tree__text"><span class="culmen-json-view__entry" data-kind="number"><span class="culmen-json-view__key" translate="no">age</span>: <span class="culmen-json-view__value" translate="no">36</span></span></span></span></div><div class="culmen-tree__item" role="treeitem" id="item-team" tabindex="-1" aria-labelledby="label-team" aria-level="1" aria-posinset="4" aria-setsize="4" data-level="1" style="--tree-level:1"><span class="culmen-tree__label" id="label-team" data-level="1"><span class="culmen-tree__text"><span class="culmen-json-view__entry" data-kind="null"><span class="culmen-json-view__key" translate="no">team</span>: <span class="culmen-json-view__value" translate="no">null</span></span></span></span></div></div></div>',
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-kind"],
  cssVars: [
    "--culmen-json-view-bg",
    "--culmen-json-view-border",
    "--culmen-json-view-key",
    "--culmen-json-view-string",
    "--culmen-json-view-number",
    "--culmen-json-view-word",
  ],
  keyboard: {
    "ArrowUp / ArrowDown": "the row above or below",
    ArrowRight: "open a branch, or go to its first entry",
    ArrowLeft: "close a branch, or go to the branch around the row",
    "Home / End": "the first or the last row",
    Enter: "open or close a branch",
    Typing: "the next row that starts with that text",
  },
  a11y: {
    role: "tree",
    wcag: ["1.3.1", "1.4.1", "1.4.3", "1.4.10", "2.1.1", "2.4.3", "2.4.7", "2.5.8", "4.1.2"],
  },
  searchWords: ["json viewer", "json tree", "object inspector", "payload", "api response"],
  useWhen: [
    "Showing the input or the result of a tool, a request or an event to a person who builds with it",
    "Looking into a large or nested value where only a few parts matter",
  ],
  doNotUseWhen: [
    "A few named values that anyone should read: use DescriptionList",
    "Rows with the same fields: use Table or DataTable",
    "JSON whose exact text matters, such as a file: use CodeBlock",
    "Files, pages or categories: use Tree",
  ],
});
