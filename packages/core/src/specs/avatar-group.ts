import { defineSpec } from "../spec.ts";

const person = (name: string, initials: string) =>
  `<li class="culmen-avatar-group__item"><span class="culmen-avatar" role="img" aria-label="${name}"><span class="culmen-avatar__fallback">${initials}</span></span></li>`;

export default defineSpec({
  name: "AvatarGroup",
  category: "data-display",
  status: "beta",
  since: "0.4",
  summary:
    "Overlapping avatars of the people who share something, such as the members of a channel, with a count of the rest.",
  parts: {
    root: { element: "ul" },
    item: { element: "li" },
    more: { element: "span" },
  },
  props: {
    size: { type: ["sm", "md", "lg"], default: "md" },
  },
  data: {
    "aria-label": { type: "string", required: true, holds: "What the people have in common" },
    people: {
      type: "list",
      required: true,
      of: {
        name: { type: "string", required: true, holds: "The name, which gives the initials" },
        src: { type: "url", loads: "image", holds: "The picture" },
      },
      holds: "The people, the most relevant first",
    },
    max: { type: "number", holds: "The most avatars to show, 4 unless given" },
    total: { type: "number", holds: "How many people there are, when the list leaves some out" },
  },
  markup: {
    html: `<ul class="culmen-avatar-group" role="list" aria-label="Members">${person("Ada Reyes", "AR")}${person("Ben Ito", "BI")}<li class="culmen-avatar-group__item"><span class="culmen-avatar culmen-avatar-group__more" role="img" aria-label="3 more"><span class="culmen-avatar__fallback">+3</span></span></li></ul>`,
    slots: {},
    attributes: { size: ["data-size", { on: ".culmen-avatar", name: "data-size" }] },
  },
  dataAttributes: ["data-size"],
  cssVars: ["--culmen-avatar-group-overlap", "--culmen-avatar-group-ring"],
  keyboard: {},
  a11y: { role: "list", wcag: ["1.1.1", "1.3.1", "1.4.3"] },
  searchWords: ["avatar stack", "facepile"],
  useWhen: ["Showing at a glance who takes part in a chat, a document or a task"],
  doNotUseWhen: [
    "The names matter: list them with Item",
    "One person: use Avatar",
    "Agents at work in a document: use AgentPresence",
  ],
});
