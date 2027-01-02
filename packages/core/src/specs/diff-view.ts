import { defineSpec } from "../spec.ts";

const tags = { hunk: "span", context: "span", add: "ins", remove: "del" };
const markers = { hunk: "", context: "", add: "+", remove: "-" };

const token = (kind: string, text: string) => `<span data-token="${kind}">${text}</span>`;

const line = (kind: keyof typeof tags, oldNumber: string, newNumber: string, text: string) =>
  `<${tags[kind]} class="culmen-diff-view__line" data-kind="${kind}"><span class="culmen-diff-view__number" aria-hidden="true">${oldNumber}</span><span class="culmen-diff-view__number" aria-hidden="true">${newNumber}</span><span class="culmen-diff-view__marker">${markers[kind]}</span><span class="culmen-diff-view__text">${text}</span></${tags[kind]}>`;

const lines = [
  line("hunk", "", "", "@@ -10,4 +10,5 @@"),
  line(
    "context",
    "10",
    "10",
    `${token("keyword", "export")} ${token("keyword", "async")} ${token("keyword", "function")} ${token("function", "retry")}(run) {`,
  ),
  line("remove", "11", "", `  ${token("keyword", "await")} ${token("function", "run")}();`),
  line(
    "add",
    "",
    "11",
    `  ${token("keyword", "const")} result = ${token("keyword", "await")} ${token("function", "run")}();`,
  ),
  line(
    "add",
    "",
    "12",
    `  ${token("keyword", "if")} (result.ok) ${token("keyword", "return")} result;`,
  ),
  line("context", "12", "13", "}"),
];

export default defineSpec({
  name: "DiffView",
  category: "data-display",
  status: "beta",
  since: "0.3",
  summary:
    "Shows what changed in one file, in one column or side by side, with line numbers, code colors, added and removed lines marked by a sign as well as a color, and the totals in the header.",
  behavior: [
    "The language of the code colors comes from the extension of fileName. Set language when the name does not say it, or highlight to null for plain text. Each side is colored on its own, so a comment or string that spans lines keeps its color.",
    "words underlines the words that changed where one line replaces another. Two lines with little in common, or longer than 2,000 characters, get no marks.",
    "With layout set to split, the two sides wrap long lines and need at least 40rem between them. In less room the lines stand in one column and scroll sideways, with each removed line directly above the one that replaces it. Give it a parent with a width of its own, because a split diff does not widen its parent.",
    "fold hides runs of unchanged lines, keeping three beside each change, behind a button that says which lines it holds. The button stays in place when it opens them, so focus stays on it and a second press folds them again.",
    "Lines between two hunks are not in the patch. Pass newText or oldText to offer them in folds too. A text that does not match the patch is ignored.",
    "changes takes the staged changes of createStagedChanges. A change belongs to the hunk whose key it holds, and to this file when its target is fileName. diffHunks gives the keys. When several changes sit on one hunk, the last one not undone is shown.",
    "onKeep and onUndo get the ids of the change and ChangeDetails. DiffView never edits text or remembers an answer: it shows the status, saving and problem that changes holds, so a refused press changes nothing.",
    "While a change is saving, and once it is kept or undone, the button that no longer applies ignores a press but keeps focus. If a hunk leaves the patch while one of its buttons has focus, focus moves to the diff.",
    "A screen reader hears the result when a change is kept, undone or runs into a problem, not when the diff first appears.",
    "Code reads left to right on a right-to-left page.",
  ],
  parts: {
    root: { element: "figure" },
    header: { element: "figcaption" },
    file: { element: "span" },
    stats: { element: "span" },
    added: { element: "span" },
    removed: { element: "span" },
    pre: { element: "pre" },
    code: { element: "code" },
    line: { element: "span" },
    number: { element: "span" },
    marker: { element: "span" },
    text: { element: "span" },
    word: { element: "mark" },
    fold: { element: "button" },
    foldLabel: { element: "span" },
    change: { element: "span" },
    changeLabel: { element: "span" },
    changeState: { element: "span" },
    problem: { element: "span" },
    actions: { element: "span" },
    keep: { element: "button" },
    undo: { element: "button" },
    status: { element: "span" },
  },
  props: {
    layout: { type: ["unified", "split"], default: "unified" },
    words: { type: "boolean", default: false },
    fold: { type: "boolean", default: false },
  },
  state: {
    openFolds: {
      type: "readonly number[]",
      holds: "The first line number, in the new file, of each fold that is open",
    },
  },
  data: {
    patch: {
      type: "string",
      required: true,
      holds: "The change to one file as a unified diff, with an @@ line above each hunk",
    },
    fileName: { type: "string", holds: "The path of the file, shown in the header" },
    language: {
      type: "string",
      holds: "The language of the code, such as ts, when the file name does not say it",
    },
    newText: {
      type: "string",
      holds: "The whole file after the change, so the lines the patch leaves out can be opened",
    },
    oldText: {
      type: "string",
      holds: "The whole file before the change, for when newText is not at hand",
    },
  },
  actions: {
    keep: {
      summary: "Keep one staged change",
      inputs: {
        change: { type: "string", required: true, holds: "The id of the staged change" },
      },
      effect: "change",
    },
    undo: {
      summary: "Undo one staged change",
      inputs: {
        change: { type: "string", required: true, holds: "The id of the staged change" },
      },
      effect: "change",
    },
  },
  other: {
    highlight:
      "Splits code into colored tokens by language; Culmen's highlighter by default, null for no colors",
    changes:
      "Changes of an agent, each marking the hunk that its key names; with fileName, only those whose target is that name",
    onKeep: "Runs with the ids of the changes to keep; adds a Keep button to each change",
    onUndo: "Runs with the ids of the changes to undo; adds an Undo button to each change",
  },
  spoken: {
    "A change is kept, undone or not saved": {
      says: "diffView.result",
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: `<figure class="culmen-diff-view"><figcaption class="culmen-diff-view__header"><span class="culmen-diff-view__file" translate="no"></span><span class="culmen-diff-view__stats"><span class="culmen-diff-view__added">+2</span><span class="culmen-diff-view__removed">−1</span></span></figcaption><pre class="culmen-diff-view__pre" tabindex="0"><code class="culmen-diff-view__code">${lines.join("")}</code></pre></figure>`,
    slots: { fileName: ".culmen-diff-view__file" },
    attributes: { layout: "data-layout" },
  },
  dataAttributes: ["data-layout", "data-kind", "data-token", "data-state"],
  cssVars: [
    "--culmen-diff-view-bg",
    "--culmen-diff-view-border",
    "--culmen-diff-view-added",
    "--culmen-diff-view-removed",
    "--culmen-diff-view-added-word",
    "--culmen-diff-view-removed-word",
  ],
  keyboard: {
    Tab: "reach the diff, which scrolls with the arrow keys, then each fold and each Keep and Undo button",
    "Enter / Space":
      "open or close the focused fold, or keep or undo the change that the focused button names",
  },
  a11y: {
    role: "figure",
    wcag: ["1.3.1", "1.4.1", "1.4.3", "1.4.10", "2.1.1", "2.4.7", "2.5.8", "4.1.2", "4.1.3"],
  },
  searchWords: ["code diff", "compare code", "patch"],
  useWhen: [
    "Showing the edit an agent made or proposes to one file, before or after it is applied",
    "Comparing two versions of a file in a wide panel: set layout to split",
    "Letting a person answer each change an agent proposes in a file: stage one change per hunk and pass changes, onKeep and onUndo",
  ],
  doNotUseWhen: [
    "Listing which files changed: use FileChanges",
    "Showing code with no change marks: use CodeBlock",
    "Showing what a command printed: use TerminalOutput",
  ],
});
