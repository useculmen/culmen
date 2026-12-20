import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "LiveRegion",
  category: "foundations",
  status: "beta",
  summary:
    "Announces a status message to screen readers when its text changes, without moving focus.",
  parts: { root: { element: "div" } },
  props: {
    politeness: { type: ["polite", "assertive"], default: "polite" },
  },
  markup: {
    html: '<div class="culmen-live-region" aria-atomic="true"></div>',
    slots: { children: ".culmen-live-region" },
    attributes: { politeness: "aria-live" },
  },
  dataAttributes: [],
  cssVars: [],
  keyboard: {},
  a11y: { role: "status", wcag: ["4.1.3"] },
  useWhen: [
    "Telling screen reader users that something finished, such as Saved or 3 results",
    "An urgent message that must interrupt, with politeness set to assertive",
  ],
  doNotUseWhen: [
    "The message should also be seen: use Toast or Alert",
    "Streaming text, word by word: announce once when it completes",
  ],
});
