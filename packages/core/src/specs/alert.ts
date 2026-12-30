import { alertIcons } from "../alert.ts";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Alert",
  category: "feedback",
  status: "beta",
  since: "0.2",
  summary:
    "A callout in the flow of the page with a title and a description, in a neutral, accent or status color.",
  behavior: [
    "Alert draws a whole alert from its title, description and actions. Compose the parts for any other layout.",
    "A decorative icon leads it: info for neutral and accent, success, warning, and error for danger. An app can name another icon, which is drawn as a line icon, or turn it off.",
    "onClose adds a close button at the end of the first line. The app removes the alert when it is called, and moves focus if something else should have it.",
  ],
  parts: {
    root: { element: "div" },
    icon: { element: "svg" },
    title: { element: "div" },
    description: { element: "div" },
    actions: { element: "div" },
    close: { element: "button" },
  },
  props: {
    variant: {
      type: ["neutral", "accent", "success", "warning", "danger"],
      default: "neutral",
    },
  },
  data: {
    title: { type: "content", required: true, holds: "What happened" },
    description: { type: "content", holds: "What it means, or what to do" },
    actions: { type: "components", holds: "One or two small buttons that deal with it" },
  },
  other: {
    onClose:
      "Runs when the close button is pressed; adds the button, and the app removes the alert",
    closeLabel: 'The name of the close button; default "Dismiss"',
    icon: "Replaces the icon of the variant, or false for no icon",
    label: 'The name of the close button; default "Dismiss"',
  },
  markup: {
    html: `<div class="culmen-alert"><svg class="culmen-icon culmen-alert__icon" data-size="md" aria-hidden="true"><use href="#${alertIcons.neutral.name}"></use></svg><div class="culmen-alert__title">Payment failed</div><div class="culmen-alert__description">Update your card to keep your plan.</div></div>`,
    slots: {},
    attributes: { variant: "data-variant" },
  },
  dataAttributes: ["data-variant", "data-own-icon"],
  cssVars: ["--culmen-alert-bg", "--culmen-alert-border", "--culmen-alert-icon"],
  keyboard: { Tab: "move through the actions, then to the close button" },
  a11y: { role: "none", wcag: ["1.3.1", "1.4.1", "1.4.3", "1.4.11", "2.1.1", "4.1.2", "4.1.3"] },
  searchWords: [
    "error message",
    "success message",
    "banner",
    "callout",
    "notice",
    "inline message",
    "warning",
    "warning message",
  ],
  useWhen: [
    "Telling the user something about the page or a section that stays until it is resolved",
    "Showing the result of an action in place: add role alert or status so it is announced",
  ],
  doNotUseWhen: [
    "A brief message that goes away by itself: use Toast",
    "A decision the user must make before going on: use AlertDialog",
    "A short status label: use Badge",
  ],
});
