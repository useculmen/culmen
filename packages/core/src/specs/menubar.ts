import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Menubar",
  category: "navigation",
  status: "beta",
  since: "0.2",
  summary:
    "A row of menus like a desktop app's, with one tab stop and arrow keys between the menus. Each menu uses Menu's content and items.",
  parts: {
    root: { element: "div" },
    trigger: { element: "button" },
  },
  props: {},
  markup: {
    html: '<div class="culmen-menubar" role="menubar" aria-label="App" aria-orientation="horizontal"><button class="culmen-menubar__trigger" type="button" role="menuitem" aria-haspopup="menu" aria-expanded="false" tabindex="0">File</button><button class="culmen-menubar__trigger" type="button" role="menuitem" aria-haspopup="menu" aria-expanded="false" tabindex="-1">Edit</button><button class="culmen-menubar__trigger" type="button" role="menuitem" aria-haspopup="menu" aria-expanded="false" tabindex="-1">View</button></div>',
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-open"],
  cssVars: ["--culmen-menubar-bg", "--culmen-menubar-border"],
  keyboard: {
    ArrowRight: "next menu, opening it if a menu is open",
    ArrowLeft: "previous menu, opening it if a menu is open",
    ArrowDown: "open the focused menu at its first item",
    Enter: "open the focused menu",
    Space: "open the focused menu",
    Escape: "close the open menu and return focus to its trigger",
    Tab: "leave the menubar",
  },
  a11y: { role: "menubar", wcag: ["1.3.1", "1.4.11", "2.1.1", "2.4.7", "2.5.8", "4.1.2"] },
  searchWords: ["menu bar", "application menu"],
  useWhen: [
    "An editor or desktop-style app whose commands fall into several named menus, such as File, Edit and View",
  ],
  doNotUseWhen: [
    "Links between pages: use NavigationMenu or Sidebar",
    "A single menu of actions: use Menu",
    "Frequent commands shown as buttons: use Toolbar",
  ],
});
