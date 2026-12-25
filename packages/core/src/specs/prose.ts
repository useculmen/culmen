import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Prose",
  category: "foundations",
  status: "beta",
  since: "0.6",
  summary:
    "Gives plain HTML, such as an article, a help page or release notes, Culmen's type, spacing and colors.",
  behavior: [
    "It styles the elements inside it, so the HTML needs no classes: headings, paragraphs, lists, quotes, code, tables, images, captions, keys, definitions, `details` and footnotes marked `data-footnotes`.",
    "Prose does not clean HTML. For HTML that comes as text, pass `innerHTML`, and only with text that your app trusts or has sanitized.",
    "`md` matches the text of a chat and of the controls around it. `lg` is a reading size for a page or a long document. At `lg` it fills its parent, which needs a width of its own, and its headings get smaller when that width is under 32rem.",
    'It sets no maximum width. Put it in a Container with `size="sm"` for lines that are easy to read.',
    'A table that is wider than its column scrolls sideways. Give such a table `tabindex="0"`, so that people can scroll it with the keyboard in every browser.',
    "A Culmen component inside it, and everything in that component, keeps its own look. So does Markdown or another Prose, with its own `size`.",
    "Each block sets only the space above it, so a new block at the end moves nothing that already shows.",
  ],
  parts: { root: { element: "div" } },
  props: {
    size: { type: ["md", "lg"], default: "md" },
  },
  markup: {
    html: '<div class="culmen-prose"></div>',
    slots: { children: ".culmen-prose" },
    attributes: { size: "data-size" },
  },
  dataAttributes: ["data-size"],
  cssVars: [
    "--culmen-prose-gap",
    "--culmen-prose-rule",
    "--culmen-prose-code-bg",
    "--culmen-prose-link",
  ],
  keyboard: {},
  a11y: { role: "generic", wcag: ["1.3.1", "1.4.3", "1.4.4", "1.4.10", "1.4.12", "2.4.7"] },
  searchWords: ["typography", "article", "html content"],
  useWhen: [
    "Showing HTML from a content system, a Markdown build step or a rich text field",
    "Writing a long page, such as a help article or a policy, in plain elements",
  ],
  doNotUseWhen: [
    "The text comes from an agent or is Markdown: use Markdown, which has the same look and lets no HTML through",
    "Setting one line or one paragraph: use Text or Heading",
    "Laying out controls or cards: use Stack or Grid",
  ],
});
