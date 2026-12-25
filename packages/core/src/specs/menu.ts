import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Menu",
  category: "overlays",
  status: "beta",
  since: "0.1",
  summary:
    "Offers a short list of actions and options from a button, chosen with the pointer or the keyboard.",
  behavior: [
    "On a small touch screen the menu opens as a sheet from the bottom edge, and a submenu takes its place.",
    "Checkbox items toggle an option and radio items pick one of a group, both keeping the menu open.",
    "An item or a submenu trigger can lead with a decorative icon, and the other labels in that menu then line up with its label.",
  ],
  parts: {
    root: { element: "div" },
    item: { element: "div" },
    checkboxItem: { element: "div" },
    radioGroup: { element: "div" },
    radioItem: { element: "div" },
    group: { element: "div" },
    groupLabel: { element: "div" },
    separator: { element: "div" },
    trigger: { element: "button" },
    contextTrigger: { element: "div" },
    subTrigger: { element: "div" },
    subContent: { element: "div" },
    icon: { element: "svg" },
  },
  props: {
    side: { type: ["bottom", "top", "left", "right"], default: "bottom" },
    align: { type: ["start", "center", "end"], default: "start" },
  },
  other: {
    icon: "The icon before an item's label; on Sidebar.ItemMenu, the icon of its button in place of three dots",
    items: "The actions in the menu, each with its id, label and onSelect",
  },
  markup: {
    html: '<div class="culmen-menu" id="menu" role="menu" popover="manual"><div class="culmen-menu__item" role="menuitem" tabindex="-1"></div><div class="culmen-menu__item" role="menuitem" tabindex="-1" aria-disabled="true" data-disabled></div><div class="culmen-menu__separator" role="separator"></div><div class="culmen-menu__item" role="menuitemcheckbox" tabindex="-1" aria-checked="true" data-checked></div><div class="culmen-menu__group" role="group"><div class="culmen-menu__item" role="menuitemradio" tabindex="-1" aria-checked="true" data-checked></div><div class="culmen-menu__item" role="menuitemradio" tabindex="-1" aria-checked="false" data-unchecked></div></div><div class="culmen-menu__separator" role="separator"></div><div class="culmen-menu__item culmen-menu__sub-trigger" role="menuitem" tabindex="-1" aria-haspopup="menu" aria-expanded="false"></div><div class="culmen-menu__item" role="menuitem" tabindex="-1" data-destructive></div></div>',
    slots: {},
    attributes: { side: "data-side", align: "data-align" },
  },
  dataAttributes: ["data-side", "data-align", "data-open"],
  cssVars: [
    "--culmen-menu-bg",
    "--culmen-menu-fg",
    "--culmen-menu-border",
    "--culmen-menu-shadow",
    "--culmen-menu-item-bg-highlighted",
    "--culmen-menu-min-width",
  ],
  keyboard: {
    Enter:
      "open the menu from the trigger, run the highlighted item and close the menu, or toggle the highlighted checkbox or radio item",
    Space:
      "open the menu from the trigger, run the highlighted item and close the menu, or toggle the highlighted checkbox or radio item",
    ArrowDown: "open the menu from the trigger, or highlight the next item",
    ArrowUp: "open the menu at its last item, or highlight the previous item",
    ArrowRight: "open the highlighted submenu and highlight its first item",
    ArrowLeft: "close the submenu and highlight its trigger",
    Home: "highlight the first item",
    End: "highlight the last item",
    Escape: "close the menu and return focus to the trigger",
    "Printable characters": "highlight the next item whose text starts with them",
    "Shift+F10": "open the menu from inside a context trigger area",
  },
  a11y: { role: "menu", wcag: ["1.3.1", "1.4.3", "1.4.11", "2.1.1", "2.4.3", "2.4.7", "4.1.2"] },
  searchWords: [
    "dropdown",
    "dropdown menu",
    "context menu",
    "overflow menu",
    "three dots menu",
    "kebab",
    "actions menu",
  ],
  useWhen: [
    "The user picks one of a few actions that apply to a control or a row, such as Rename or Delete",
    "The user toggles view options, such as showing hidden files or choosing a sort order",
    "Grouping a few related actions one level deep, such as Move to with a list of folders",
    "An area such as a canvas, a file list or a row offers actions on right-click or long press, as a context menu, with the same actions reachable another way",
  ],
  doNotUseWhen: [
    "Choosing a value for a form field: use Select",
    "Navigating between pages: use links",
    "Showing fields or rich content: use Popover",
  ],
});
