import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Icon",
  category: "foundations",
  status: "beta",
  since: "0.2",
  summary:
    "A small picture with one clear meaning, drawn from an imported icon or by its name, and sized to the text around it.",
  behavior: [
    "An icon given by its name loads the drawings of every icon the first time one shows, and keeps its space until then. Import the icon when you know it, so it is there at once and the app ships only what it uses.",
    "When an imported icon changes to another, the shapes both share stay in place and the others come in, so change the icon of one Icon instead of showing a second one.",
    "An animated icon plays its motion once when the pointer or the keyboard focus reaches the control around it, and on a press where the screen has no hover. It stays still for people who ask for reduced motion.",
    "The icon of a file's type has a color of its own for light and dark mode. Set --culmen-icon-file to draw them all in one color.",
  ],
  parts: {
    root: { element: "svg" },
    use: { element: "use" },
  },
  props: {
    size: { type: ["sm", "md", "lg"], default: "md" },
    twoTone: { type: "boolean", default: false },
    animated: { type: "boolean", default: false },
  },
  other: {
    icon: "The drawing from @culmen/icons, or the name of one to load",
    label: "What the icon means, for screen readers; without it the icon is hidden from them",
    decorative:
      "Says that the icon adds nothing to the text beside it, so screen readers skip it; give this or label",
  },
  markup: {
    html: '<svg class="culmen-icon" aria-hidden="true"><use></use></svg>',
    slots: {},
    attributes: { size: "data-size", twoTone: "data-two-tone", animated: "data-animated" },
    forward: "use",
  },
  dataAttributes: ["data-size", "data-two-tone", "data-animated"],
  cssVars: [
    "--culmen-icon-size",
    "--culmen-icon-stroke",
    "--culmen-icon-peak",
    "--culmen-icon-body",
  ],
  keyboard: {},
  a11y: { role: "img", wcag: ["1.1.1", "1.4.11"] },
  useWhen: [
    "Showing which kind of file a row, tab or attachment holds, with the name that fileTypeIcon gives",
    "Marking an action or a status beside its text label",
    "Standing alone as a control's only content, with a label",
  ],
  doNotUseWhen: [
    "A picture of a person or an organization: use Avatar",
    "Work in progress: use Spinner",
  ],
});
