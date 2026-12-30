import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Item",
  category: "data-display",
  status: "beta",
  since: "0.2",
  summary:
    "One row that pairs media with a title, a description and trailing actions, such as a file, a member or a setting in a list.",
  behavior: [
    "Item draws the whole row from its title, description, media and actions. Compose the parts for any other layout.",
    "The title stays on one line and ends in an ellipsis when it is too long. Put text that people must read in full in the description.",
  ],
  parts: {
    root: { element: "div" },
    media: { element: "div" },
    content: { element: "div" },
    title: { element: "div" },
    description: { element: "p" },
    actions: { element: "div" },
  },
  props: {
    variant: { type: ["plain", "outline"], default: "plain" },
  },
  data: {
    title: { type: "content", required: true, holds: "What the row is about" },
    description: { type: "content", holds: "A line under the title" },
    media: { type: "component", holds: "A picture at the start, such as an avatar" },
    actions: { type: "components", holds: "What stands at the end, such as a badge or a button" },
  },
  markup: {
    html: '<div class="culmen-item"><div class="culmen-item__media">AR</div><div class="culmen-item__content"><div class="culmen-item__title">Ada Reyes</div><p class="culmen-item__description">ada@example.com</p></div><div class="culmen-item__actions">Owner</div></div>',
    slots: {},
    attributes: { variant: "data-variant" },
  },
  dataAttributes: ["data-variant"],
  cssVars: ["--culmen-item-padding", "--culmen-item-gap"],
  keyboard: {},
  a11y: { role: "none", wcag: ["1.3.1", "1.4.3", "1.4.11"] },
  searchWords: ["list item", "row", "media object", "list"],
  useWhen: [
    "Rows in a list of people, files or settings, each with a title and optional actions",
    "A single summary row inside a Card or a Popover",
  ],
  doNotUseWhen: [
    "Rows the user compares field by field: use Table",
    "Options the user picks from: use Select, Menu or RadioGroup",
  ],
});
