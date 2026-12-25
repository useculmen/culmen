import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Shimmer",
  category: "feedback",
  status: "beta",
  since: "0.3",
  summary:
    "Sweeps a highlight through a short line of text to show that an agent is still working on it.",
  parts: { root: { element: "span" } },
  props: {},
  markup: {
    html: '<span class="culmen-shimmer"></span>',
    slots: { children: ".culmen-shimmer" },
    attributes: {},
  },
  dataAttributes: [],
  cssVars: ["--culmen-shimmer-color", "--culmen-shimmer-highlight", "--culmen-shimmer-duration"],
  keyboard: {},
  a11y: { role: "none", wcag: ["1.4.3", "2.2.2", "2.3.3"] },
  searchWords: ["loading text", "thinking text"],
  useWhen: [
    "A short label names work an agent is doing right now, such as Thinking or Searching the web",
  ],
  doNotUseWhen: [
    "The content has not loaded and its shape is known: use Skeleton",
    "Work of unknown length has no words to show: use Spinner",
    "The label reports what an agent is doing across a whole run: use AgentStatus",
  ],
});
