import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Empty",
  category: "feedback",
  status: "beta",
  since: "0.2",
  summary:
    "The placeholder a list, table or page shows when it has nothing yet: an icon, a title, a short explanation and the action that fills it.",
  behavior: [
    "Empty draws the whole placeholder from its title, description, media and actions. Its title is an h3, and headingLevel sets another level, such as 1 on a page that shows nothing else. Compose the parts for any other layout.",
  ],
  parts: {
    root: { element: "div" },
    media: { element: "div" },
    title: { element: "h3" },
    description: { element: "p" },
    actions: { element: "div" },
  },
  props: {},
  data: {
    title: { type: "content", required: true, holds: "What is missing" },
    description: { type: "content", holds: "Why, or what to do" },
    media: { type: "component", holds: "A picture above the title" },
    actions: { type: "components", holds: "The buttons that fill the space" },
  },
  other: {
    headingLevel: "The heading level of the title; default 3",
    level: "The heading level of the title; default 3",
  },
  markup: {
    html: '<div class="culmen-empty"><div class="culmen-empty__media"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 7h18M3 7v12h18V7M3 7l2-4h14l2 4"></path></svg></div><h3 class="culmen-empty__title">No projects yet</h3><p class="culmen-empty__description">Create a project to start tracking work.</p><div class="culmen-empty__actions">Create project</div></div>',
    slots: {},
    attributes: {},
  },
  dataAttributes: [],
  cssVars: ["--culmen-empty-padding", "--culmen-empty-media-size"],
  keyboard: {},
  a11y: { role: "none", wcag: ["1.1.1", "1.3.1", "1.4.3"] },
  searchWords: ["empty state", "no results", "blank slate", "zero state", "error page"],
  useWhen: [
    "A list, table or page that has no items yet, with the action that adds the first one",
    "A search or filter that matched nothing, with a way to clear it",
  ],
  doNotUseWhen: [
    "Content that is still loading: use Skeleton or Spinner",
    "A failure the user must notice: use Alert",
  ],
});
