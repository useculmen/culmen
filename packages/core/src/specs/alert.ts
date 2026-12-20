import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "Alert",
  category: "feedback",
  status: "beta",
  summary:
    "A callout in the flow of the page with a title and a description, in a neutral, accent or status color.",
  parts: {
    root: { element: "div" },
    title: { element: "div" },
    description: { element: "div" },
  },
  props: {
    variant: {
      type: ["neutral", "accent", "success", "warning", "danger"],
      default: "neutral",
    },
  },
  markup: {
    html: '<div class="culmen-alert"><div class="culmen-alert__title">Payment failed</div><div class="culmen-alert__description">Update your card to keep your plan.</div></div>',
    slots: {},
    attributes: { variant: "data-variant" },
  },
  dataAttributes: ["data-variant"],
  cssVars: ["--culmen-alert-bg", "--culmen-alert-border", "--culmen-alert-title"],
  keyboard: {},
  a11y: { role: "none", wcag: ["1.3.1", "1.4.1", "1.4.3", "1.4.11", "4.1.3"] },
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
