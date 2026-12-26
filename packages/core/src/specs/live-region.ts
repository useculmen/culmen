import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "LiveRegion",
  category: "foundations",
  status: "beta",
  since: "0.2",
  summary:
    "Announces a status message to screen readers when its text changes, without moving focus.",
  behavior: [
    "Scripted bindings send the text to one queue that the whole page shares, so two regions never talk over each other. A polite message waits for the one before it, and an assertive one goes first. Every text is read in turn. Give a `topic` to a region that shows one changing thing, such as a number of results, and a newer text replaces the one that waits.",
    "Code that has no element of its own calls `announce` from `@culmen/core`, which also takes a topic, a priority and the level of detail that a message needs.",
    "Components built on UI SDK parts, such as Select and the notices of Toast, join the same queue. There a newer text replaces the one that waits, except that every toast is read.",
    "Without JavaScript the element is a live region of its own.",
  ],
  parts: { root: { element: "div" } },
  props: {
    politeness: { type: ["polite", "assertive"], default: "polite" },
  },
  other: {
    topic:
      "What the text is about: newer text on the same topic replaces text still waiting to be read",
    level:
      'How much detail the person must want to hear it: "quiet" is always read, "brief", the default, unless the level is quiet, "full" only at the full level',
  },
  spoken: {
    "The text changes": {
      says: { holds: "The text, before other messages when `politeness` is `assertive`" },
      priority: "next",
      level: "brief",
    },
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
  searchWords: ["screen reader announcement", "aria live"],
  useWhen: [
    "Telling screen reader users that something finished, such as Saved or 3 results",
    "An urgent message that must interrupt, with politeness set to assertive",
  ],
  doNotUseWhen: [
    "The message should also be seen: use Toast or Alert",
    "Streaming text, word by word: announce once when it completes",
  ],
});
