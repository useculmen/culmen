import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "FileIcon",
  category: "foundations",
  status: "beta",
  summary:
    "A full-color glyph for a file's type, picked from the file's name and drawn from the file icon sprite, sized to the text around it.",
  parts: {
    root: { element: "svg" },
    use: { element: "use" },
  },
  props: {
    size: { type: ["sm", "md", "lg"], default: "md" },
  },
  markup: {
    html: '<svg class="culmen-file-icon" aria-hidden="true"><use></use></svg>',
    slots: {},
    attributes: { size: "data-size" },
    forward: "use",
  },
  dataAttributes: ["data-size"],
  cssVars: ["--culmen-file-icon-size"],
  keyboard: {},
  a11y: { role: "img", wcag: ["1.1.1"] },
  useWhen: [
    "Showing which kind of file a row, tab, attachment or change holds, beside its name",
    "Telling files apart at a glance in a file tree or a list of changed files",
  ],
  doNotUseWhen: [
    "An action, a status or a folder: use Icon",
    "A preview of the file's contents: show a thumbnail",
  ],
});
