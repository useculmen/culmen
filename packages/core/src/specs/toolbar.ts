import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Toolbar",
  category: "actions",
  status: "beta",
  since: "0.2",
  summary:
    "A row of related controls with one tab stop and arrow keys between them, in groups split by separators.",
  parts: {
    root: { element: "div" },
    group: { element: "div" },
    button: { element: "button" },
    link: { element: "a" },
    separator: { element: "div" },
  },
  props: {
    orientation: { type: ["horizontal", "vertical"], default: "horizontal" },
  },
  markup: {
    html: '<div class="culmen-toolbar" role="toolbar" aria-label="Formatting"><div class="culmen-toolbar__group" role="group" aria-label="Style"><button class="culmen-button" type="button" data-variant="ghost" data-size="sm" tabindex="0">Bold</button><button class="culmen-button" type="button" data-variant="ghost" data-size="sm" tabindex="-1" aria-pressed="true">Italic</button></div><div class="culmen-toolbar__separator" role="separator"></div><a class="culmen-toolbar__link" href="/help" tabindex="-1">Help</a></div>',
    slots: {},
    attributes: { orientation: ["data-orientation", "aria-orientation"] },
  },
  dataAttributes: ["data-orientation"],
  cssVars: ["--culmen-toolbar-bg", "--culmen-toolbar-border"],
  keyboard: {
    ArrowRight: "next control in a horizontal toolbar",
    ArrowLeft: "previous control in a horizontal toolbar",
    ArrowDown: "next control in a vertical toolbar",
    ArrowUp: "previous control in a vertical toolbar",
    Home: "first control",
    End: "last control",
    Tab: "leave the toolbar",
  },
  a11y: { role: "toolbar", wcag: ["1.3.1", "1.4.11", "2.1.1", "2.4.3", "2.4.7", "2.5.8", "4.1.2"] },
  searchWords: ["action bar", "button bar"],
  useWhen: [
    "Frequent commands for one surface, such as formatting in an editor, gathered into one tab stop",
  ],
  doNotUseWhen: [
    "Two or three unrelated buttons: place Buttons side by side",
    "Commands grouped under named menus: use Menubar",
    "Navigation between pages: use NavigationMenu or Sidebar",
  ],
});
