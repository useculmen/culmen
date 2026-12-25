import { defineSpec } from "../spec.ts";

const icon = (name: string, className = "", size = "md") =>
  `<svg class="culmen-icon${className}" data-size="${size}" aria-hidden="true"><use href="#${name}"></use></svg>`;

const button = (variant: string, label: string, name: string) =>
  `<button type="button" class="culmen-button culmen-action-group__action" data-variant="${variant}" data-size="md"${variant === "solid" ? " data-primary" : ""}>${icon(name, " culmen-button__icon")}<span class="culmen-button__label">${label}</span></button>`;

export default defineSpec({
  name: "ActionGroup",
  category: "actions",
  status: "beta",
  since: "0.7",
  summary:
    "A row of buttons from a list of actions. In a narrow place the main action stays and the rest folds into a More menu.",
  behavior: [
    "The group folds by the width of the nearest size container around it, such as PageHeader or Container, and not by the width of the screen. Below 40rem every action that is not `primary` moves into the More menu.",
    "The group is no size container itself, because one has no width of its own in a row. With no container around it, it never folds. Card is none either, so put `container-type: inline-size` on a Card whose actions must fold.",
    "One action that is not `primary` stays a button at every width, because a menu of one saves nothing.",
    "Mark one action as `primary`, the one people come for. It is the filled button. The others are outlined, and the ones with an `icon` and `labelHidden` show only their icon, with the label in a tooltip.",
    "`keys` only shows a shortcut in the tooltip and tells screen readers about it. The app listens for the keys.",
    "A disabled action keeps its place in the tab order, so people can find it, and does nothing.",
    "Give the group an `aria-label` when a page has more than one.",
  ],
  parts: {
    root: { element: "div" },
    action: { element: "button" },
    more: { element: "button" },
  },
  props: {},
  needsApp: true,
  data: {
    actions: {
      type: "list",
      of: {
        value: { type: "string", required: true, holds: "What tells the action apart" },
        label: { type: "string", required: true, holds: "What it does, such as New order" },
        primary: {
          type: "boolean",
          holds: "Whether it is the main action, which stays a button in a narrow place",
        },
        labelHidden: {
          type: "boolean",
          holds: "Whether its button shows only the icon, with the label in a tooltip",
        },
        keys: { type: "string", holds: "The shortcut the app gives it, such as mod+k" },
        disabled: { type: "boolean", holds: "Whether it cannot be used now" },
      },
      required: true,
      holds: "What a person can do, in order, each with an `icon` if you like",
    },
  },
  other: {
    onAction: "Runs when a person presses an action or picks it in the More menu, with its `value`",
  },
  markup: {
    html: `<div class="culmen-action-group" role="group" data-collapsible>${button("outline", "Import", "upload")}<button type="button" class="culmen-button culmen-icon-button culmen-action-group__action" data-variant="ghost" data-size="md" aria-label="Help"><span class="culmen-button__label">${icon("help")}</span></button>${button("solid", "New order", "add")}<button type="button" class="culmen-button culmen-icon-button culmen-action-group__more" data-variant="ghost" data-size="md" aria-label="More actions" aria-haspopup="menu" aria-expanded="false"><span class="culmen-button__label">${icon("more-horizontal")}</span></button></div>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-collapsible", "data-primary"],
  cssVars: ["--culmen-action-group-gap"],
  keyboard: {
    Tab: "reach each action and More",
    "Enter / Space": "run the focused action, or open More",
    "ArrowDown / ArrowUp": "open More from its button, and move in it",
    Escape: "close More and return focus to its button",
  },
  a11y: {
    role: "group",
    wcag: ["1.3.1", "1.4.3", "1.4.10", "2.1.1", "2.4.3", "2.4.7", "2.5.8", "4.1.2"],
  },
  searchWords: ["overflow menu", "page actions", "more menu", "action list", "responsive buttons"],
  useWhen: [
    "The actions of a page in a PageHeader, or of a panel, that must fit on a desktop and on a phone",
    "Three or more actions of which one matters most",
  ],
  doNotUseWhen: [
    "One or two buttons: use Button",
    "Buttons joined into one control: use ButtonGroup",
    "Commands that share one tab stop, such as in an editor: use Toolbar",
    "Actions that are always behind one button: use Menu",
  ],
});
