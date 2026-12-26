import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "ButtonGroup",
  category: "actions",
  status: "beta",
  since: "0.2",
  summary: "Related buttons or toggles joined into one labelled control, side by side or stacked.",
  parts: {
    root: { element: "div" },
  },
  props: {
    orientation: { type: ["horizontal", "vertical"], default: "horizontal" },
  },
  markup: {
    html: '<div class="culmen-button-group" role="group" aria-label="Text alignment"><button class="culmen-button" type="button" data-variant="outline" data-size="md"><span class="culmen-button__label">Left</span></button><button class="culmen-button" type="button" data-variant="outline" data-size="md"><span class="culmen-button__label">Center</span></button><button class="culmen-button" type="button" data-variant="outline" data-size="md"><span class="culmen-button__label">Right</span></button></div>',
    slots: {},
    attributes: { orientation: "data-orientation" },
  },
  dataAttributes: ["data-orientation"],
  cssVars: [],
  keyboard: { Tab: "next button in the group" },
  a11y: { role: "group", wcag: ["1.3.1", "2.4.6", "4.1.2"] },
  searchWords: ["split button", "joined buttons"],
  useWhen: [
    "A few related actions that belong together, such as alignment or zoom in and out",
    "A main action joined to a menu button with more options",
  ],
  doNotUseWhen: [
    "One choice from a set that stays selected: use ToggleGroup",
    "Unrelated actions: space the buttons apart",
    "Many actions: use Toolbar",
  ],
});
