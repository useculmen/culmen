import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Skeleton",
  category: "feedback",
  status: "beta",
  since: "0.2",
  summary:
    "A pulsing placeholder in the shape of content that is still loading, hidden from assistive technology.",
  behavior: ["It stays invisible for the first 300 ms, so short waits show no flicker."],
  parts: {
    root: { element: "div" },
  },
  props: {
    shape: { type: ["rectangle", "circle", "text"], default: "rectangle" },
  },
  markup: {
    html: '<div class="culmen-skeleton" aria-hidden="true"></div>',
    slots: {},
    attributes: { shape: "data-shape" },
  },
  dataAttributes: ["data-shape"],
  cssVars: ["--culmen-skeleton-bg", "--culmen-skeleton-radius"],
  keyboard: {},
  a11y: { role: "none", wcag: ["1.3.1", "2.3.3"] },
  searchWords: ["loading placeholder", "placeholder", "loading state"],
  useWhen: [
    "Holding the layout of a card, list or avatar while its data loads",
    "Loading takes long enough to notice but the shape of the result is known",
  ],
  doNotUseWhen: [
    "The shape of the result is unknown: use Spinner",
    "Progress can be measured, or the wait passes about 10 seconds: use Progress",
    "Announcing that content is loading: set aria-busy on the region that will hold it",
  ],
});
