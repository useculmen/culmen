import type { TocItem } from "@culmen/core";

const fields =
  "Every request carries the address it came from, the time it arrived and the account it belongs to. The server keeps them for thirty days, and a person with the right role can read them on the Activity page.";

const steps =
  "Open the settings of the workspace and choose the keys page. Create a key, give it a name that says where it is used, and copy it once. It is not shown again, so keep it somewhere safe.";

export const guideWidth = "min(46rem, 100vw - 2rem)";

const sections = [
  { id: "keys", label: "Create a key", level: 1, text: [steps, fields] },
  { id: "scopes", label: "Choose what it can do", level: 2, text: [fields] },
  { id: "rotate", label: "Replace an old key", level: 2, text: [steps, fields] },
  { id: "limits", label: "Limits", level: 1, text: [fields, steps] },
  { id: "errors", label: "Errors", level: 1, text: [fields] },
  { id: "help", label: "Get help", level: 1, text: ["Write to the support team."] },
] as const;

export const guideSections = (prefix: string) =>
  sections.map(({ id, ...section }) => ({ ...section, id: `${prefix}-${id}` }));

export const guideItems = (prefix: string): TocItem[] =>
  guideSections(prefix).map(({ id, label, level }) => ({ id, label, level }));

export const guideReport = [
  "# Why uploads failed on Friday",
  "",
  "Uploads failed for 41 minutes. No file was lost.",
  "",
  "## What happened",
  "",
  "The storage service answered slowly, and every client tried again at the same moment. The queue grew faster than the workers could empty it.",
  "",
  "### The first ten minutes",
  "",
  "Two workers restarted and took their old jobs again, so the same files were sent twice. The duplicates were dropped later.",
  "",
  "### How it ended",
  "",
  "The team paused new uploads, let the queue drain and turned them on again in steps.",
  "",
  "## What changes",
  "",
  "- Clients wait longer after each failed attempt.",
  "- The queue has a limit and says so when it is full.",
  "- An alert starts at half of that limit.",
  "",
  "## What happened",
  "",
  "The same words as an earlier heading still get a link of their own.",
].join("\n");
