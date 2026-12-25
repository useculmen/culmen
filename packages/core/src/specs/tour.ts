import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Tour",
  category: "overlays",
  status: "beta",
  since: "0.5",
  summary:
    "Walks a person through parts of a screen, one short card at a time, with the part it describes lit up.",
  behavior: [
    "Each step names its target with a CSS selector or a function. A step whose target is missing or hidden shows its card in the middle of the screen, and moves to the target if it appears later.",
    "The target is scrolled into view, and the card and the light follow it when the page moves.",
    "A tour returns the focus to where it was, unless that has left the page.",
    "The page stays usable, and a press outside the card does not end the tour.",
    "A tour that opens again starts at its first step, unless the app holds the step.",
    "The card's code loads when a tour first opens.",
  ],
  parts: {
    root: { element: "div" },
    text: { element: "div" },
    footer: { element: "div" },
    count: { element: "span" },
    spotlight: { element: "div" },
  },
  props: {},
  data: {
    steps: {
      type: "list",
      required: true,
      of: {
        target: { type: "string", holds: "A CSS selector for the part the step points at" },
        title: { type: "content", required: true, holds: "What the part is" },
        description: { type: "content", required: true, holds: "What the part is for" },
      },
      holds: "The steps in order",
    },
  },
  state: {
    open: { type: "boolean", holds: "Whether the tour is showing" },
    step: { type: "number", holds: "The position of the current step, counted from 0" },
  },
  needsApp: true,
  spoken: {
    "The step changes": {
      says: { holds: "The title and the description of the step" },
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: '<div class="culmen-popover culmen-tour" id="tour" role="dialog" popover="manual" aria-labelledby="tour-title" aria-describedby="tour-description"><div class="culmen-tour__text" aria-live="polite"><h2 class="culmen-popover__title" id="tour-title"></h2><p class="culmen-popover__description" id="tour-description"></p></div><div class="culmen-tour__footer"><span class="culmen-tour__count">1 of 3</span><button class="culmen-button" type="button" data-variant="ghost" data-size="sm"><span class="culmen-button__label">Skip</span></button><button class="culmen-button" type="button" data-size="sm"><span class="culmen-button__label">Next</span></button></div></div>',
    slots: { title: ".culmen-popover__title", description: ".culmen-popover__description" },
    attributes: {},
  },
  dataAttributes: [],
  cssVars: ["--culmen-tour-shade"],
  keyboard: {
    Tab: "move between the card's buttons and the page",
    Enter: "press the focused button, which is next when the tour opens",
    Escape: "end the tour and return focus to where it was",
  },
  a11y: {
    role: "dialog",
    wcag: ["1.3.1", "1.4.3", "2.1.1", "2.1.2", "2.4.3", "2.4.7", "2.4.11", "4.1.2", "4.1.3"],
  },
  searchWords: ["onboarding", "product tour", "coach marks", "guided tour"],
  useWhen: ["A person sees a screen for the first time and two to five parts need pointing out"],
  doNotUseWhen: [
    "One control needs a short hint: use Tooltip",
    "One new part whose explanation can wait until the person asks: use Coachmark",
    "Tasks that a person does over days: use Checklist",
    "The person has to finish steps in order: use Stepper",
    "The message matters after the first visit: use Alert",
  ],
});
