import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "A2uiSurface",
  category: "ai",
  status: "beta",
  summary:
    "Renders an interface that an agent describes with A2UI v0.9 messages, using Culmen components for the basic catalog, and reports the person's edits and actions back.",
  behavior: [
    "While streaming, a component that has not arrived yet shows as a placeholder.",
    "An image, video or audio file from the agent shows as a link until the media policy allows its URL.",
  ],
  parts: {
    root: { element: "div" },
    card: { element: "div" },
    row: { element: "div" },
    column: { element: "div" },
    list: { element: "div" },
    text: { element: "span" },
    image: { element: "img" },
    icon: { element: "svg" },
    video: { element: "video" },
    audio: { element: "audio" },
    tabs: { element: "div" },
    trigger: { element: "span" },
    choices: { element: "fieldset" },
    legend: { element: "legend" },
    error: { element: "p" },
    pending: { element: "div" },
  },
  props: { streaming: { type: "boolean", default: false } },
  markup: {
    html: '<div class="culmen-a2ui-surface" data-surface-id="booking"><div class="culmen-card culmen-a2ui-surface__card"><div class="culmen-a2ui-surface__column"><h3 class="culmen-a2ui-surface__text" data-variant="h3">Book a table</h3><div class="culmen-field"><label class="culmen-field__label" id="name-label" for="name-control">Name</label><input type="text" id="name-control" aria-labelledby="name-label" class="culmen-text-field" data-size="md"></div><label class="culmen-checkbox"><input type="checkbox" class="culmen-checkbox__input"><span class="culmen-checkbox__label">Send me updates</span></label><div class="culmen-a2ui-surface__row" data-justify="end"><button type="button" class="culmen-button" data-variant="solid" data-size="md"><span class="culmen-button__label"><span class="culmen-a2ui-surface__text" data-variant="body">Book</span></span></button></div></div></div></div>',
    slots: {},
    attributes: { streaming: ["data-streaming", "aria-busy"] },
  },
  dataAttributes: [
    "data-surface-id",
    "data-streaming",
    "data-justify",
    "data-align",
    "data-direction",
    "data-variant",
    "data-fit",
    "data-icon",
  ],
  cssVars: ["--culmen-a2ui-surface-gap"],
  keyboard: { Tab: "move through the surface's controls in order" },
  a11y: { role: "generic", wcag: ["1.3.1", "1.4.3", "2.1.1", "2.4.3", "4.1.2"] },
  useWhen: [
    "Showing a form, card or choice that an agent generates at run time",
    "Rendering A2UI messages from an agent over any transport",
  ],
  doNotUseWhen: [
    "The interface is known at build time: compose Culmen components directly",
    "Showing the agent's text answer: use Message and Markdown",
  ],
});
