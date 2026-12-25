import { defineSpec } from "../spec.ts";

const agent = (status: string, name: string, y: number) =>
  `<div class="culmen-agent-presence__agent" data-status="${status}" aria-hidden="true" style="translate: 24px ${y}px; inline-size: 160px; block-size: 36px;"><span class="culmen-agent-presence__name" dir="auto">${name}</span></div>`;

export default defineSpec({
  name: "AgentPresence",
  category: "agents",
  status: "beta",
  since: "0.4",
  summary:
    "Draws a frame with the agent's name around the control an agent is using, so the person can see where it works.",
  behavior: [
    "It lies over the page, open dialogs included, and never takes a click or focus.",
    "Bindings set the place and size of each frame in its style attribute, and data-below when the name has no room above the control.",
    "The frame follows its control when the page scrolls, resizes or moves it. It is dashed while the agent waits for the person.",
    "Assistive technology hears which agents are using the page and which are waiting, not every control they touch.",
  ],
  parts: {
    root: { element: "div" },
    status: { element: "p" },
    agent: { element: "div" },
    name: { element: "span" },
  },
  props: {},
  other: {
    agents:
      "Where each agent works now: the agent, the element it uses and whether it is running or waiting; an empty list draws nothing",
  },
  spoken: {
    "An agent waits for the person": {
      says: "agentPresence.waiting",
      priority: "next",
      level: "brief",
    },
    "An agent starts to use the page": {
      says: "agentPresence.running",
      priority: "whenever",
      level: "brief",
    },
  },
  markup: {
    html: `<div class="culmen-agent-presence" popover="manual"><p class="culmen-agent-presence__status" role="status">Planner is using this page. Buyer is waiting for you</p>${agent("running", "Planner", 48)}${agent("waiting", "Buyer", 120)}</div>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-status", "data-below"],
  cssVars: ["--culmen-agent-presence-color", "--culmen-agent-presence-fg"],
  keyboard: {},
  a11y: { role: "status", wcag: ["1.4.1", "1.4.3", "1.4.11", "4.1.3"] },
  searchWords: ["agent cursor"],
  useWhen: ["Agents operate the controls on a page the person is also using"],
  doNotUseWhen: [
    "Saying what an agent is doing in words: use AgentStatus",
    "Asking before an agent acts: use ApprovalRequest",
    "Listing what an agent changed: use ChangeReview",
  ],
});
