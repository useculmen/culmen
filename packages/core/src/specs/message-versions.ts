import { defineSpec } from "../spec.ts";

const step = (part: string, label: string, icon: string) =>
  `<button class="culmen-button culmen-icon-button culmen-message-versions__${part}" type="button" aria-label="${label}" data-variant="ghost" data-size="sm"><span class="culmen-button__label"><svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#${icon}"></use></svg></span></button>`;

export default defineSpec({
  name: "MessageVersions",
  category: "conversation",
  status: "beta",
  since: "0.4",
  summary:
    "Steps between the versions of a message: the responses an agent gave to the same prompt, or the edits of a prompt. Shows which version is on screen and how many there are.",
  parts: {
    root: { element: "div" },
    previous: { element: "button" },
    count: { element: "span" },
    status: { element: "span" },
    next: { element: "button" },
  },
  props: {},
  data: {
    total: { type: "number", required: true, holds: "How many versions there are" },
  },
  state: { value: { type: "number", holds: "Which version shows, counted from 1" } },
  other: {
    previousLabel:
      "Accessible name of the button for the version before, Previous version by default",
    nextLabel: "Accessible name of the button for the next version, Next version by default",
    status:
      "What a screen reader hears in place of Version {current} of {total}; the numbers on screen stay",
  },
  needsApp: true,
  spoken: {
    "Another version shows": { says: "messageVersions.status", priority: "next", level: "quiet" },
  },
  markup: {
    html: `<div class="culmen-message-versions" role="group" aria-label="Versions">${step("previous", "Previous version", "chevron-left")}<span class="culmen-message-versions__count" aria-hidden="true">2 / 3</span><span class="culmen-message-versions__status" role="status">Version 2 of 3</span>${step("next", "Next version", "chevron-right")}</div>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: [],
  cssVars: ["--culmen-message-versions-fg"],
  keyboard: {
    Enter: "show the previous or the next version",
    Space: "show the previous or the next version",
  },
  a11y: { role: "group", wcag: ["1.3.1", "1.4.3", "2.1.1", "2.5.8", "4.1.2", "4.1.3"] },
  searchWords: ["regenerate", "response versions", "branches"],
  useWhen: [
    "A message has more than one version, because the person asked again or edited the prompt, and they can step between them",
  ],
  doNotUseWhen: [
    "Moving between pages of results: use Pagination",
    "Taking the work back to an earlier point: use Checkpoint",
    "A message has one version: show nothing",
  ],
});
