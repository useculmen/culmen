import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Text",
  category: "foundations",
  status: "beta",
  since: "0.2",
  summary: "Body text in the type scale, with a tone, a weight and optional truncation.",
  parts: { root: { element: "span" } },
  props: {
    size: { type: ["xs", "sm", "md", "lg"], default: "md" },
    tone: {
      type: ["default", "muted", "accent", "success", "warning", "danger"],
      default: "default",
    },
    weight: { type: ["regular", "medium", "semibold"], default: "regular" },
    truncate: { type: "boolean", default: false },
  },
  data: { children: { type: "content", required: true, holds: "The text" } },
  other: {
    as: 'The element to render; default "span"',
  },
  markup: {
    html: '<span class="culmen-text"></span>',
    slots: { children: ".culmen-text" },
    attributes: {
      size: "data-size",
      tone: "data-tone",
      weight: "data-weight",
      truncate: "data-truncate",
    },
  },
  dataAttributes: ["data-size", "data-tone", "data-weight", "data-truncate"],
  cssVars: ["--culmen-text-size", "--culmen-text-color"],
  keyboard: {},
  a11y: { role: "none", wcag: ["1.4.3", "1.4.4", "1.4.12"] },
  searchWords: ["paragraph", "typography", "label"],
  useWhen: [
    "Setting a paragraph, caption or inline phrase in the type scale",
    "Muting secondary text or cutting a long value to one line",
  ],
  doNotUseWhen: [
    "The text titles a section: use Heading",
    "The text labels a form control: use Field",
    "A short status label in a pill: use Badge",
  ],
});
