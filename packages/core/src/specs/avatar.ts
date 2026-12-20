import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "Avatar",
  category: "data-display",
  status: "beta",
  summary:
    "A round picture of a person or team that shows initials until the image loads, or if it fails. Built on UI SDK avatar.",
  parts: {
    root: { element: "span" },
    image: { element: "img" },
    fallback: { element: "span" },
  },
  props: {
    size: { type: ["sm", "md", "lg"], default: "md" },
  },
  markup: {
    html: '<span class="culmen-avatar"><span class="culmen-avatar__fallback">AL</span></span>',
    slots: {},
    attributes: { size: "data-size" },
  },
  dataAttributes: ["data-size", "data-loading-status"],
  cssVars: ["--culmen-avatar-size", "--culmen-avatar-bg"],
  keyboard: {},
  a11y: { role: "img", wcag: ["1.1.1", "1.4.3"] },
  useWhen: [
    "Showing who wrote a message, owns a task or is signed in",
    "A list of people where a face or initials help scanning",
  ],
  doNotUseWhen: [
    "A product or file icon: use an icon",
    "The person's name is the only content: show the name as text",
  ],
});
