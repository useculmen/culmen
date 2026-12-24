import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Markdown",
  category: "data-display",
  status: "beta",
  summary:
    "Renders Markdown from an agent as it streams, re-parsing only the block still being written, with no raw HTML and only http and https links.",
  behavior: [
    'It looks like Prose. `size="lg"` sets a document at a reading size, such as a report in an ArtifactPanel, and keeps `md` for a chat. At `lg` it fills its parent, which needs a width of its own, and its headings get smaller in a narrow column.',
    "A link to the `mention:` scheme, such as `[@Ada](mention:ada)` or `[#launch](mention:launch)`, shows as a mention: its label, as written, in a span. It reads the text PromptEditor writes for a mention. Other token types, such as a command, show their label as text.",
    "Pass `mention` to draw each one yourself, such as a link that opens a HoverCard. It gets `type`, which is `mention`, the `id` after the scheme and the `label`. The `id` is whatever the model wrote, so check it and encode it before it goes into an address. Give what you draw the class `culmen-markdown__mention` to keep the look. When it returns nothing, such as for a person the app does not know, the label shows in the span.",
    "While a response streams, a mention that is half written shows its label and no brackets. A drawn mention stays the same element while more text streams, so it keeps focus and hover.",
    "A link to the `cite:` scheme, such as `[1](cite:retry-guide)`, is a citation. Pass `citation` to draw it as an InlineCitation, and tell the agent which source ids it can cite. It gets `type`, which is `citation`, the `id` and the `label`. When it returns nothing, such as for a source the app does not know, the label shows in brackets. A citation with a number for its label does not show while it is half written.",
  ],
  parts: { root: { element: "div" }, mention: { element: "span" } },
  props: {
    size: { type: ["md", "lg"], default: "md" },
    streaming: { type: "boolean", default: false },
  },
  data: { children: { type: "content", required: true, holds: "The text, written in Markdown" } },
  markup: {
    html: '<div class="culmen-prose culmen-markdown"></div>',
    slots: { children: ".culmen-markdown" },
    attributes: { size: "data-size", streaming: ["data-streaming", "aria-busy"] },
  },
  dataAttributes: ["data-size", "data-streaming"],
  cssVars: [
    "--culmen-prose-gap",
    "--culmen-prose-rule",
    "--culmen-prose-code-bg",
    "--culmen-prose-link",
    "--culmen-markdown-mention-bg",
    "--culmen-markdown-mention-fg",
  ],
  keyboard: {},
  a11y: { role: "generic", wcag: ["1.3.1", "1.4.3", "1.4.10", "1.4.12", "2.4.4", "4.1.3"] },
  useWhen: ["Showing a response that may hold Markdown, whether it is still streaming or complete"],
  doNotUseWhen: [
    "Showing text the person typed: render it as plain text in Message",
    "Showing trusted HTML from your own app: use Prose",
  ],
});
