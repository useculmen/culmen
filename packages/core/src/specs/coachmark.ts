import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Coachmark",
  category: "overlays",
  status: "beta",
  since: "0.7",
  summary:
    "A small dot on a part of the screen that is new. Pressing the dot opens a short card about the part, and the dot goes away once the card closes.",
  behavior: [
    "It wraps the part it is about, so the dot moves, scrolls and hides with it. It cannot wrap one item of a Toolbar, ButtonGroup, Tabs or Sidebar: wrap the whole group, or show a Badge.",
    "The card opens only when a person presses the dot or the app sets open. The dot pulses three times and then rests, and does not pulse for a person who prefers reduced motion.",
    "Closing the card marks the coachmark as seen, whether by its button, an action, Escape, the dot or a press elsewhere. The app remembers seen, and can refuse the change to keep the dot.",
    "The card has one button that closes it, and can have one action beside it, such as starting a Tour. A press of the action closes the card too.",
    "When the dot is gone, focus goes to the first control of the part it was on. Keep the Coachmark in place and set seen, because an app that draws the bare part instead loses the focus.",
    "Set seen while a Tour runs, so the dot does not compete with it.",
    "Where a parent clips the dot, --culmen-coachmark-offset moves it inward.",
    "The card's code loads when the pointer or focus first reaches the dot.",
  ],
  parts: {
    root: { element: "span" },
    target: { element: "span" },
    trigger: { element: "button" },
    mark: { element: "span" },
    card: { element: "div" },
    footer: { element: "div" },
    actions: { element: "div" },
  },
  props: {},
  data: {
    children: { type: "component", required: true, holds: "The part that is new" },
    title: { type: "string", required: true, holds: "What is new" },
    description: { type: "content", required: true, holds: "What the part does" },
    actions: { type: "components", holds: "One small button or link that goes further" },
    label: { type: "string", holds: "The name of the dot, in place of New and the title" },
  },
  state: {
    open: { type: "boolean", holds: "Whether the card is showing" },
    seen: { type: "boolean", holds: "Whether the person has closed the card, so no dot shows" },
  },
  needsApp: true,
  other: {
    side: 'The side of the target where the card opens; default "bottom"',
  },
  markup: {
    html: '<span class="culmen-coachmark"><span class="culmen-coachmark__target"></span><button class="culmen-coachmark__trigger" type="button" aria-label="New: Export to a file" aria-haspopup="dialog" aria-expanded="false"><span class="culmen-coachmark__mark"></span></button></span>',
    slots: { children: ".culmen-coachmark__target" },
    attributes: {},
  },
  dataAttributes: ["data-seen"],
  cssVars: ["--culmen-coachmark-mark", "--culmen-coachmark-offset"],
  keyboard: {
    Tab: "reach the dot right after the part it is on",
    "Enter / Space": "open the card from the dot, or press the focused button of the card",
    Escape: "close the card, which takes the dot away",
  },
  a11y: {
    role: "dialog",
    wcag: ["1.3.1", "1.4.3", "1.4.11", "2.1.1", "2.2.2", "2.4.3", "2.4.7", "2.5.8", "4.1.2"],
  },
  searchWords: ["hint", "feature callout", "beacon", "onboarding tip"],
  useWhen: [
    "One part of a screen is new or easy to miss, and the explanation can wait until the person asks",
  ],
  doNotUseWhen: [
    "More than two parts of one screen need pointing out: use Tour",
    "A control needs its name or its shortcut shown: use Tooltip",
    "A label that nobody presses: use Badge",
    "The person has to read it before going on: use Alert",
  ],
});
