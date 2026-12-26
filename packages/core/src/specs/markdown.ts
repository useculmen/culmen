import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "Markdown",
  category: "data-display",
  status: "beta",
  since: "0.1",
  summary:
    "Renders Markdown from an agent as it streams, re-parsing only the block still being written, with no raw HTML and only http and https links. It can draw math and diagrams.",
  behavior: [
    'It looks like Prose. `size="lg"` sets a document at a reading size, such as a report in an ArtifactPanel, and keeps `md` for a chat. At `lg` it fills its parent, which needs a width of its own, and its headings get smaller in a narrow column.',
    "A link to the `mention:` scheme, such as `[@Ada](mention:ada)` or `[#launch](mention:launch)`, shows as a mention: its label, as written, in a span. It reads the text PromptEditor writes for a mention. Other token types, such as a command, show their label as text.",
    "Pass `mention` to draw each one yourself, such as a link that opens a HoverCard. It gets `type`, which is `mention`, the `id` after the scheme and the `label`. The `id` is whatever the model wrote, so check it and encode it before it goes into an address. Give what you draw the class `culmen-markdown__mention` to keep the look. When it returns nothing, such as for a person the app does not know, the label shows in the span.",
    "While a response streams, a mention that is half written shows its label and no brackets. A drawn mention stays the same element while more text streams, so it keeps focus and hover.",
    "A link to the `cite:` scheme, such as `[1](cite:retry-guide)`, is a citation. Pass `citation` to draw it as an InlineCitation, and tell the agent which source ids it can cite. It gets `type`, which is `citation`, the `id` and the `label`. When it returns nothing, such as for a source the app does not know, the label shows in brackets. A citation with a number for its label does not show while it is half written.",
    "Pass `code` to draw each code fence as a CodeBlock with a Copy button: `code={(block) => <CodeBlock {...block} />}`. It gets the `code` and the `language`. While the language is still being written, the function runs again for each change to it, so it can choose by language. After that the block stays the same element while its code streams, so the button keeps focus. When it returns nothing, or without `code`, the plain code shows.",
    'Pass `math` to draw formulas: install `temml`, then `math={() => import("temml")}`. The library loads when a text first holds a formula. A formula is `$x^2$` or `\\(x^2\\)` in a line, and `$$x^2$$`, `\\[x^2\\]` or a `math` fence on its own. A price such as $5 stays text: a dollar sign opens a formula only next to its first character and closes one only next to its last, and never before a digit. Text between dollar signs also stays text when it starts with a closing bracket or a quote mark and, unless it has a backslash, when it holds a quote mark or a bracket without a partner. Intervals such as `$[0, 1)$` are formulas.',
    "Formulas are MathML, so screen readers can read them, and they use the math font of the device. Set `--culmen-markdown-math-font` to use one that the app loads. A formula with a link or a picture shows as its source, and colors are left out, so text always has the color of what is around it.",
    'Pass `diagram` to draw `mermaid` fences: install `mermaid` 13, then `diagram={() => import("mermaid")}`. The library loads when a text first holds a diagram. A diagram is a picture in token colors, drawn again when the mode changes. Its links do nothing and it loads nothing. Its name comes from `accTitle` or `title`, so ask the agent to write one. The source is under the picture. A content security policy must allow `data:` in `img-src`, or the source shows instead.',
    "The source shows while a formula or a diagram is half written, on the server, until its library has loaded, when it is not valid, and when a formula with its macros written out is too long. A drawn one stays as it is while more text streams. A wide one scrolls in its own box, which then takes the focus.",
    'Pass `headingIds` to give each heading an id, for a link to one heading or for TableOfContents. The id is the text you pass, a hyphen and the words of the heading: `headingIds="report"` turns `## Next steps` into `report-next-steps`, and a second one into `report-next-steps-2`. Use another text for each Markdown on the page. While a heading is still being written its id changes with each word, so read the items when it is settled.',
  ],
  parts: {
    root: { element: "div" },
    mention: { element: "span" },
    formula: { element: "span" },
    diagram: { element: "div" },
  },
  props: {
    size: { type: ["md", "lg"], default: "md" },
    streaming: { type: "boolean", default: false },
  },
  data: { children: { type: "content", required: true, holds: "The text, written in Markdown" } },
  other: {
    highlight:
      "Splits code into colored tokens by language; Culmen's highlighter by default, null for no colors",
    mention: "Draws a mention; default its label",
    citation: "Draws a citation; default its label in brackets",
    code: "Draws a code block in place of the plain one",
    math: 'Loads the math renderer, such as () => import("temml"); without it math stays as written',
    diagram: "Loads the library that draws Mermaid diagrams; without it they stay as code",
    headingIds:
      "Gives each heading an id that starts with this text, for links to one heading; without it headings have no id",
  },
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
    "--culmen-markdown-math-font",
  ],
  keyboard: {},
  a11y: { role: "generic", wcag: ["1.3.1", "1.4.3", "1.4.10", "1.4.12", "2.4.4", "4.1.3"] },
  searchWords: ["streaming response", "streaming text", "render markdown"],
  useWhen: ["Showing a response that may hold Markdown, whether it is still streaming or complete"],
  doNotUseWhen: [
    "Showing text the person typed: render it as plain text in Message",
    "Showing trusted HTML from your own app: use Prose",
  ],
});
