import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "CodeBlock",
  category: "ai",
  status: "beta",
  summary:
    "Shows a block of code with its language and a copy button, colors its tokens for common languages, and scrolls sideways for long lines unless wrapping is on.",
  parts: {
    root: { element: "figure" },
    header: { element: "figcaption" },
    language: { element: "span" },
    copy: { element: "button" },
    pre: { element: "pre" },
    code: { element: "code" },
    token: { element: "span" },
    status: { element: "span" },
  },
  props: {
    wrap: { type: "boolean", default: false },
  },
  markup: {
    html: '<figure class="culmen-code-block"><figcaption class="culmen-code-block__header"><span class="culmen-code-block__language"></span><button class="culmen-button culmen-code-block__copy" type="button" data-variant="ghost" data-size="sm"><span class="culmen-button__label"></span></button></figcaption><pre class="culmen-code-block__pre" tabindex="0"><code class="culmen-code-block__code"></code></pre><span class="culmen-code-block__status" role="status"></span></figure>',
    slots: {
      language: ".culmen-code-block__language",
      copyLabel: ".culmen-code-block__copy .culmen-button__label",
      children: ".culmen-code-block__code",
    },
    attributes: { wrap: "data-wrap" },
  },
  dataAttributes: ["data-wrap", "data-token"],
  cssVars: ["--culmen-code-block-bg", "--culmen-code-block-border"],
  keyboard: {
    Tab: "reach the copy button, then the code, which scrolls with the arrow keys",
  },
  a11y: { role: "figure", wcag: ["1.3.1", "1.4.10", "2.1.1", "2.5.8", "4.1.3"] },
  useWhen: [
    "Showing code that the person will read or copy, such as a model's answer or a snippet",
  ],
  doNotUseWhen: [
    "A short identifier inside a sentence: use inline code",
    "Live command output: use TerminalOutput",
  ],
});
