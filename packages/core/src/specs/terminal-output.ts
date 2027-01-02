import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "TerminalOutput",
  category: "data-display",
  status: "beta",
  since: "0.3",
  summary:
    "Shows a command an agent ran, whether it is running, done or failed, and what it printed, with terminal colors kept.",
  behavior: [
    "follow limits the height of the output and keeps the view at its end while output arrives. Scrolling up stops that and leaves the reader's place alone, with an arrow button that jumps to the end. Scrolling back to the end, or pressing the button, starts it again.",
    "Line numbers count from startLine and are not picked up when the output is selected. markedLines names lines by the number they would show and marks them with a bar at their start as well as a tint. A wrapped line keeps its number at its first row.",
    "foldAfter shows that many lines of longer output, with a button that gives the line count and opens the rest. A color that runs over several lines is kept on each.",
    "Turning on line numbers, marked lines or folding renders one element for each line. A marked line is a mark element.",
  ],
  parts: {
    root: { element: "figure" },
    header: { element: "figcaption" },
    command: { element: "span" },
    status: { element: "span" },
    pre: { element: "pre" },
    code: { element: "code" },
    line: { element: "span" },
    jump: { element: "button" },
    fold: { element: "button" },
  },
  props: {
    status: { type: ["running", "done", "failed"], default: "done" },
    wrap: { type: "boolean", default: false },
    lineNumbers: { type: "boolean", default: false },
    follow: { type: "boolean", default: false },
  },
  data: {
    output: {
      type: "string",
      required: true,
      holds: "What the command printed, with its terminal color codes",
    },
    command: { type: "string", holds: "The command that was run" },
    statusLabel: { type: "string", holds: "Words for the status, such as Exit 1" },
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
    expanded: { type: "boolean", holds: "Whether folded output is open" },
  },
  other: {
    jumpLabel: 'The name of the button that scrolls to the end; default "Jump to the end"',
  },
  markup: {
    html: '<figure class="culmen-terminal-output"><figcaption class="culmen-terminal-output__header"><span class="culmen-terminal-output__command" translate="no"></span><span class="culmen-terminal-output__status"></span></figcaption><pre class="culmen-terminal-output__pre" tabindex="0"><code class="culmen-terminal-output__code"></code></pre><button class="culmen-button culmen-icon-button culmen-terminal-output__jump" type="button" aria-label="Jump to the end" data-variant="outline" data-size="sm"><span class="culmen-button__label"><svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#arrow-down"></use></svg></span></button><button class="culmen-button culmen-code-block__fold" type="button" data-variant="ghost" data-size="sm" aria-expanded="false"><span class="culmen-button__label"></span></button></figure>',
    slots: {
      command: ".culmen-terminal-output__command",
      statusLabel: ".culmen-terminal-output__status",
      children: ".culmen-terminal-output__code",
      foldLabel: ".culmen-code-block__fold .culmen-button__label",
    },
    attributes: {
      status: "data-status",
      wrap: "data-wrap",
      lineNumbers: "data-line-numbers",
      follow: "data-follow",
    },
  },
  dataAttributes: [
    "data-status",
    "data-wrap",
    "data-line-numbers",
    "data-follow",
    "data-line",
    "data-color",
    "data-bold",
    "data-dim",
  ],
  cssVars: [
    "--culmen-terminal-output-bg",
    "--culmen-terminal-output-border",
    "--culmen-terminal-output-mark",
    "--culmen-terminal-output-mark-bg",
    "--culmen-terminal-output-max-block-size",
  ],
  keyboard: {
    Tab: "reach the output, which scrolls with the arrow keys",
    End: "go to the end of followed output, which follows it again",
    "Enter / Space": "open or fold long output, or jump to the end, on their buttons",
  },
  a11y: { role: "figure", wcag: ["1.3.1", "1.4.1", "1.4.3", "1.4.10", "2.1.1"] },
  searchWords: [
    "console",
    "shell output",
    "logs",
    "command output",
    "stack trace",
    "error trace",
    "test results",
  ],
  useWhen: [
    "Showing the output of a shell command an agent ran, such as an install",
    "Showing a stack trace: set status to failed. For a trace beside the code it points at, mark the lines with markedLines on CodeBlock",
    "Showing a test run: set status, and give statusLabel the result in words, such as 2 of 48 failed. SegmentedBar shows the totals",
  ],
  doNotUseWhen: [
    "Showing the log of a service or a job, to search, filter or follow over thousands of lines: use LogViewer",
    "Showing source code to read or copy: use CodeBlock",
    "Showing what changed in a file: use DiffView",
    "Showing a tool call that is not a shell command: use ToolCall",
  ],
});
