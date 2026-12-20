import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "TerminalOutput",
  category: "agentic",
  status: "beta",
  summary:
    "Shows a command an agent ran, whether it is running, succeeded or failed, and what it printed, with terminal colors kept.",
  parts: {
    root: { element: "figure" },
    header: { element: "figcaption" },
    command: { element: "span" },
    status: { element: "span" },
    pre: { element: "pre" },
    code: { element: "code" },
  },
  props: {
    status: { type: ["running", "succeeded", "failed"], default: "succeeded" },
    wrap: { type: "boolean", default: false },
  },
  markup: {
    html: '<figure class="culmen-terminal-output"><figcaption class="culmen-terminal-output__header"><span class="culmen-terminal-output__command"></span><span class="culmen-terminal-output__status"></span></figcaption><pre class="culmen-terminal-output__pre" tabindex="0"><code class="culmen-terminal-output__code"></code></pre></figure>',
    slots: {
      command: ".culmen-terminal-output__command",
      statusLabel: ".culmen-terminal-output__status",
      children: ".culmen-terminal-output__code",
    },
    attributes: { status: "data-status", wrap: "data-wrap" },
  },
  dataAttributes: ["data-status", "data-wrap", "data-color", "data-bold", "data-dim"],
  cssVars: ["--culmen-terminal-output-bg", "--culmen-terminal-output-border"],
  keyboard: {
    Tab: "reach the output, which scrolls with the arrow keys",
  },
  a11y: { role: "figure", wcag: ["1.3.1", "1.4.1", "1.4.3", "1.4.10", "2.1.1"] },
  useWhen: ["Showing the output of a shell command an agent ran, such as a test run or an install"],
  doNotUseWhen: [
    "Showing source code to read or copy: use CodeBlock",
    "Showing what changed in a file: use DiffView",
    "Showing a tool call that is not a shell command: use ToolCall",
  ],
});
