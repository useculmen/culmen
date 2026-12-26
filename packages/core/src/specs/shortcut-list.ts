import { defineSpec } from "../spec.ts";

const item = (description: string, keys: string) =>
  `<div class="culmen-shortcut-list__item"><dt class="culmen-shortcut-list__description">${description}</dt><dd class="culmen-shortcut-list__keys"><kbd class="culmen-kbd">${keys}</kbd></dd></div>`;

export default defineSpec({
  name: "ShortcutList",
  category: "data-display",
  status: "beta",
  since: "0.3",
  summary:
    "Lists keyboard shortcuts as what each one does beside its keys, for a help dialog or a settings page.",
  parts: {
    root: { element: "dl" },
    item: { element: "div" },
    description: { element: "dt" },
    keys: { element: "dd" },
  },
  props: {},
  other: {
    shortcuts:
      "The shortcuts to list, each with a description and the keys as text; default those registered with a description",
  },
  markup: {
    html: `<dl class="culmen-shortcut-list">${item("Open the next issue", "J")}${item("Open the previous issue", "K")}${item("Search or run a command", "Ctrl+K")}</dl>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: [],
  cssVars: ["--culmen-shortcut-list-gap", "--culmen-shortcut-list-border"],
  keyboard: {},
  a11y: { role: "none", wcag: ["1.3.1", "1.4.3"] },
  searchWords: ["keyboard shortcuts", "hotkeys", "cheat sheet"],
  useWhen: [
    "A help dialog that shows every shortcut the screen has, opened with a key such as ?",
    "A settings page that lists the shortcuts of an app",
  ],
  doNotUseWhen: [
    "Showing one shortcut beside a button or a menu item: use Kbd",
    "Running a command by name: use CommandPalette",
  ],
});
