import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Kbd",
  category: "data-display",
  status: "beta",
  since: "0.2",
  summary: "A key or key combination the user presses, set as a small keycap.",
  parts: {
    root: { element: "kbd" },
  },
  props: {},
  markup: {
    html: '<kbd class="culmen-kbd"></kbd>',
    slots: { children: ".culmen-kbd" },
    attributes: {},
  },
  dataAttributes: [],
  cssVars: ["--culmen-kbd-bg", "--culmen-kbd-border"],
  keyboard: {},
  a11y: { role: "none", wcag: ["1.3.1", "1.4.3"] },
  searchWords: ["keyboard key", "keyboard shortcut", "hotkey"],
  useWhen: [
    "Showing a keyboard shortcut beside a menu item, a button or in help text",
    "Writing the keys of a combination, one Kbd for each key",
  ],
  doNotUseWhen: ["Inline code or a value: use code", "A status or category label: use Badge"],
});
