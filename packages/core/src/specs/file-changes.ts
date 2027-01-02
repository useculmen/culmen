import { defineSpec } from "../spec.ts";

const stat = (part: string, text: string) =>
  text && `<span class="culmen-file-changes__${part}">${text}</span>`;

const file = (status: string, label: string, path: string, added: string, removed: string) =>
  `<li class="culmen-file-changes__file" data-status="${status}"><span class="culmen-file-changes__path" translate="no">${path}</span><span class="culmen-file-changes__status">${label}</span><span class="culmen-file-changes__stats">${stat("added", added)}${stat("removed", removed)}</span></li>`;

export default defineSpec({
  name: "FileChanges",
  category: "data-display",
  status: "beta",
  since: "0.3",
  summary:
    "Lists the files an agent added, changed, deleted or renamed, with the number of lines added and removed in each.",
  parts: {
    root: { element: "section" },
    title: { element: "p" },
    files: { element: "ul" },
    file: { element: "li" },
    path: { element: "span" },
    status: { element: "span" },
    stats: { element: "span" },
    added: { element: "span" },
    removed: { element: "span" },
  },
  props: {},
  other: {
    files: "The changed files, each with its path, status and numbers of lines added and deleted",
    title: "The heading of the list; default the number of files changed",
    onSelect: "Runs with the file when its path is pressed; without it the paths are not buttons",
  },
  markup: {
    html: `<section class="culmen-file-changes" aria-labelledby="file-changes-title"><p class="culmen-file-changes__title" id="file-changes-title"></p><ul class="culmen-file-changes__files">${file("modified", "Modified", "src/retry.ts", "+12", "−3")}${file("added", "Added", "src/retry.test.ts", "+48", "")}${file("deleted", "Deleted", "src/legacy-retry.ts", "", "−20")}</ul></section>`,
    slots: { title: ".culmen-file-changes__title" },
    attributes: {},
  },
  dataAttributes: ["data-status"],
  cssVars: ["--culmen-file-changes-border", "--culmen-file-changes-bg"],
  keyboard: {
    Tab: "move between file names when they can be opened",
    Enter: "open the focused file",
  },
  a11y: { role: "region", wcag: ["1.3.1", "1.4.1", "1.4.3", "2.1.1", "4.1.2"] },
  searchWords: ["changed files", "git status"],
  useWhen: ["Summarizing which files an agent touched for one response or in a whole run"],
  doNotUseWhen: [
    "Showing the changed lines of one file: use DiffView",
    "Browsing a folder: use Tree",
    "Listing the sources a response drew on: use Sources",
  ],
});
