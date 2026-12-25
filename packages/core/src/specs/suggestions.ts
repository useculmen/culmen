import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Suggestions",
  category: "conversation",
  status: "beta",
  since: "0.2",
  summary:
    "Offers short prompts the person can send with one click, such as follow-up questions after a response or starting points in an empty conversation.",
  behavior: [
    "An app usually takes the suggestions away once one is sent. Move the focus to the prompt box then, because it is lost with the button that had it.",
  ],
  parts: {
    root: { element: "div" },
    item: { element: "button" },
  },
  props: {
    layout: { type: ["wrap", "scroll"], default: "wrap" },
  },
  data: {
    "aria-label": { type: "string", required: true, holds: "What the suggestions are for" },
    items: { type: "list", required: true, of: "string", holds: "The prompts to offer, in order" },
  },
  other: {
    onSelect: "Runs with the text of the suggestion the person presses",
  },
  needsApp: true,
  markup: {
    html: '<div class="culmen-suggestions" role="group"><button class="culmen-button culmen-suggestions__item" type="button" data-variant="outline" data-size="sm"><span class="culmen-button__label">Summarize this thread</span></button><button class="culmen-button culmen-suggestions__item" type="button" data-variant="outline" data-size="sm"><span class="culmen-button__label">Draft a reply</span></button></div>',
    slots: {},
    attributes: { layout: "data-layout" },
  },
  dataAttributes: ["data-layout"],
  cssVars: ["--culmen-suggestions-gap"],
  keyboard: { Tab: "move to the next suggestion", Enter: "send the focused suggestion" },
  a11y: { role: "group", wcag: ["1.3.1", "2.1.1", "2.4.3", "2.4.6", "2.5.8"] },
  searchWords: ["quick replies", "prompt starters", "suggested prompts"],
  useWhen: [
    "Offering likely next prompts after a response",
    "Giving an empty conversation a few starting points",
  ],
  doNotUseWhen: [
    "Choosing one value for a setting: use ToggleGroup or Select",
    "Navigating between pages: use links",
  ],
});
