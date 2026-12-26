import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Highlight",
  category: "data-display",
  status: "beta",
  since: "0.4",
  summary:
    "Text with the parts that match a search marked, so a person sees why a result was found.",
  behavior: [
    "A query as one string marks each of its words wherever it appears, in any case and with or without accents or vowel marks. A list marks each entry as it is written, which suits a phrase.",
    "When a search service already says where the matches are, give `passages` instead. They have the same format as the passages of Annotations.",
    "Most screen readers do not announce the marks, so the text has to make sense without them.",
  ],
  parts: { root: { element: "span" }, mark: { element: "mark" } },
  props: {},
  data: {
    text: { type: "string", required: true, holds: "The whole text, as plain text" },
    query: {
      type: "list",
      of: "string",
      single: true,
      holds: "What was searched for. A string marks each of its words, a list each entry",
    },
    passages: {
      type: "list",
      of: {
        start: { type: "number", required: true, holds: "Where the passage starts in the text" },
        end: { type: "number", required: true, holds: "Where it ends, after its last character" },
        quote: { type: "string", holds: "Its words, which find it again when the text changed" },
      },
      holds: "The parts to mark, when the search already found them",
    },
  },
  markup: {
    html: '<span class="culmen-highlight">Retry the <mark class="culmen-highlight__mark">upload</mark> after a timeout</span>',
    slots: {},
    attributes: {},
  },
  dataAttributes: [],
  cssVars: ["--culmen-highlight-bg"],
  keyboard: {},
  a11y: { role: "none", wcag: ["1.3.1", "1.4.3"] },
  searchWords: ["mark", "search match"],
  useWhen: ["Showing the matching words in a list of search results"],
  doNotUseWhen: [
    "A person or an agent comments on part of a text: use Annotations",
    "Coloring source code: use CodeBlock",
    "Marking a word as important: use strong text",
  ],
});
