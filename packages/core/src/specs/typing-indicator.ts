import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "TypingIndicator",
  category: "conversation",
  status: "beta",
  since: "0.4",
  summary: "Says who is writing a message right now, next to the field where people write theirs.",
  behavior: [
    "It names up to three people, and says that several are typing when there are more.",
    "It keeps its height while nobody types, so the messages do not move.",
    "A screen reader hears it when someone starts typing after it is shown, and then not again for 30 seconds, so a busy chat stays quiet.",
  ],
  parts: {
    root: { element: "div" },
    dots: { element: "span" },
    label: { element: "span" },
  },
  props: {},
  data: {
    names: { type: "list", required: true, of: "string", holds: "Who is typing" },
  },
  markup: {
    html: '<div class="culmen-typing-indicator"><span class="culmen-typing-indicator__dots" aria-hidden="true"><span></span><span></span><span></span></span><span class="culmen-typing-indicator__label">Ada Reyes is typing</span><div class="culmen-live-region" aria-atomic="true" aria-live="polite"></div></div>',
    slots: {},
    attributes: {},
  },
  dataAttributes: [],
  cssVars: ["--culmen-typing-indicator-dot-size"],
  keyboard: {},
  a11y: { role: "none", wcag: ["1.4.3", "2.2.2", "4.1.3"] },
  searchWords: ["typing dots", "is typing"],
  useWhen: ["Several people write in the same chat, and a message may be on its way"],
  doNotUseWhen: [
    "An agent is working on a response: use AgentStatus, or a Message that is streaming",
    "Showing who is online: use the presence of Avatar",
  ],
});
