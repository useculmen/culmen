import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "Markdown",
  category: "data-display",
  status: "beta",
  summary:
    "Renders Markdown from an agent as it streams, re-parsing only the block still being written, with no raw HTML and only http and https links.",
  parts: { root: { element: "div" } },
  props: {
    streaming: { type: "boolean", default: false },
  },
  data: { children: { type: "content", required: true, holds: "The text, written in Markdown" } },
  markup: {
    html: '<div class="culmen-markdown"></div>',
    slots: { children: ".culmen-markdown" },
    attributes: { streaming: ["data-streaming", "aria-busy"] },
  },
  dataAttributes: ["data-streaming"],
  cssVars: ["--culmen-markdown-code-bg", "--culmen-markdown-rule", "--culmen-markdown-link"],
  keyboard: {},
  a11y: { role: "generic", wcag: ["1.3.1", "1.4.3", "1.4.10", "1.4.12", "2.4.4", "4.1.3"] },
  useWhen: ["Showing a response that may hold Markdown, whether it is still streaming or complete"],
  doNotUseWhen: [
    "Showing text the person typed: render it as plain text in Message",
    "Showing trusted HTML from your own app: render the HTML directly",
  ],
});
