import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "CodeBlock",
  category: "data-display",
  status: "beta",
  since: "0.2",
  summary:
    "Shows a block of code with its language and a copy icon button that turns to a check once copied, colors its tokens for common languages, and scrolls sideways for long lines unless wrapping is on.",
  behavior: [
    "Characters that a person cannot see, or that change the order of the text around them, show as a code such as U+202E. Copying gives the original text.",
    "The copy button shows when the pointer or the focus is on the block. On a touch screen it always shows.",
    "A browser that refuses to copy leaves an error icon on Copy, and the component says Not copied.",
    "A file name shows in the header, beside the language when both are given.",
    "Line numbers count from startLine and are not picked up when the code is selected. markedLines names lines by the number they would show, with or without numbers on screen, and marks them with a bar at their start as well as a tint. A wrapped line keeps its number at its first row.",
    "foldAfter shows that many lines of longer code, with a button that gives the line count and opens the rest. Copy always copies the whole code.",
    "Turning on line numbers, marked lines or folding renders one element for each line. A marked line is a mark element.",
  ],
  parts: {
    root: { element: "figure" },
    header: { element: "figcaption" },
    file: { element: "span" },
    language: { element: "span" },
    copy: { element: "button" },
    pre: { element: "pre" },
    code: { element: "code" },
    line: { element: "span" },
    token: { element: "span" },
    hidden: { element: "span" },
    fold: { element: "button" },
    status: { element: "span" },
  },
  props: {
    wrap: { type: "boolean", default: false },
    lineNumbers: { type: "boolean", default: false },
  },
  data: {
    code: { type: "string", required: true, holds: "The code, exactly as it is copied" },
    language: {
      type: "string",
      holds: "The language, such as ts or sh. It is shown in the header and picks the colors",
    },
    fileName: { type: "string", holds: "The name of the file the code is from" },
    startLine: { type: "number", holds: "The number of the first line. 1 when not given" },
    markedLines: {
      type: "list",
      of: "number",
      holds: "The lines to draw attention to, by the number they show",
    },
    foldAfter: {
      type: "number",
      holds: "How many lines show before the rest is folded away. All show when not given",
    },
  },
  state: {
    expanded: { type: "boolean", holds: "Whether folded code is open" },
  },
  other: {
    copyLabel: 'The name of the copy button; default "Copy"',
    copiedLabel: 'What screen readers hear after a copy succeeds; default "Copied"',
    highlight:
      "Splits code into colored tokens by language; Culmen's highlighter by default, null for no colors",
  },
  spoken: {
    "The code is copied": { says: "codeBlock.copied", priority: "next", level: "quiet" },
    "The browser refuses to copy": { says: "copyButton.failed", priority: "now", level: "quiet" },
  },
  markup: {
    html: '<figure class="culmen-code-block"><figcaption class="culmen-code-block__header"><span class="culmen-code-block__file"></span><span class="culmen-code-block__language"></span><button class="culmen-button culmen-icon-button culmen-code-block__copy" type="button" aria-label="Copy" data-variant="ghost" data-size="sm"><span class="culmen-button__label"><svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#copy"></use></svg></span></button></figcaption><pre class="culmen-code-block__pre" tabindex="0"><code class="culmen-code-block__code"></code></pre><button class="culmen-button culmen-code-block__fold" type="button" data-variant="ghost" data-size="sm" aria-expanded="false"><span class="culmen-button__label"></span></button><span class="culmen-code-block__status" role="status"></span></figure>',
    slots: {
      fileName: ".culmen-code-block__file",
      language: ".culmen-code-block__language",
      children: ".culmen-code-block__code",
      foldLabel: ".culmen-code-block__fold .culmen-button__label",
    },
    attributes: { wrap: "data-wrap", lineNumbers: "data-line-numbers" },
  },
  dataAttributes: ["data-wrap", "data-line-numbers", "data-line", "data-token", "data-code"],
  cssVars: [
    "--culmen-code-block-bg",
    "--culmen-code-block-border",
    "--culmen-code-block-mark",
    "--culmen-code-block-mark-bg",
  ],
  keyboard: {
    Tab: "reach the copy button, then the code, which scrolls with the arrow keys",
    "Enter / Space": "open or fold long code on its button",
  },
  a11y: { role: "figure", wcag: ["1.1.1", "1.3.1", "1.4.10", "2.1.1", "2.5.8", "4.1.3"] },
  searchWords: ["snippet", "syntax highlighting"],
  useWhen: [
    "Showing code that the person will read or copy, such as an agent's response or a snippet",
  ],
  doNotUseWhen: [
    "A short identifier inside a sentence: use inline code",
    "Live command output: use TerminalOutput",
  ],
});
