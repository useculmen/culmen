import { defineSpec } from "../index.ts";

const tags = { hunk: "span", context: "span", add: "ins", remove: "del" };
const markers = { hunk: "", context: "", add: "+", remove: "-" };

const line = (kind: keyof typeof tags, oldNumber: string, newNumber: string, text: string) =>
  `<${tags[kind]} class="culmen-diff-view__line" data-kind="${kind}"><span class="culmen-diff-view__number" aria-hidden="true">${oldNumber}</span><span class="culmen-diff-view__number" aria-hidden="true">${newNumber}</span><span class="culmen-diff-view__marker">${markers[kind]}</span><span class="culmen-diff-view__text">${text}</span></${tags[kind]}>`;

export default defineSpec({
  name: "DiffView",
  category: "agentic",
  status: "beta",
  summary:
    "Shows what changed in one file as a unified diff, with line numbers, added and removed lines marked by a sign as well as a color, and the totals in the header.",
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
  },
  props: {},
  markup: {
    html: `<figure class="culmen-diff-view"><figcaption class="culmen-diff-view__header"><span class="culmen-diff-view__file"></span><span class="culmen-diff-view__stats"><span class="culmen-diff-view__added">+2</span><span class="culmen-diff-view__removed">−1</span></span></figcaption><pre class="culmen-diff-view__pre" tabindex="0"><code class="culmen-diff-view__code">${line("hunk", "", "", "@@ -10,4 +10,5 @@")}${line("context", "10", "10", "export async function retry(run) {")}${line("remove", "11", "", "  await run();")}${line("add", "", "11", "  const result = await run();")}${line("add", "", "12", "  if (result.ok) return result;")}${line("context", "12", "13", "}")}</code></pre></figure>`,
    slots: { fileName: ".culmen-diff-view__file" },
    attributes: {},
  },
  dataAttributes: ["data-kind"],
  cssVars: [
    "--culmen-diff-view-bg",
    "--culmen-diff-view-border",
    "--culmen-diff-view-added",
    "--culmen-diff-view-removed",
  ],
  keyboard: {
    Tab: "reach the diff, which scrolls with the arrow keys",
  },
  a11y: { role: "figure", wcag: ["1.3.1", "1.4.1", "1.4.3", "1.4.10", "2.1.1"] },
  useWhen: [
    "Showing the edit an agent made or proposes to one file, before or after it is applied",
  ],
  doNotUseWhen: [
    "Listing which files changed: use FileChanges",
    "Showing code with no change marks: use CodeBlock",
    "Showing what a command printed: use TerminalOutput",
  ],
});
