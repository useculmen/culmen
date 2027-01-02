import { basename, dirname } from "node:path";
import { expect, test } from "vitest";

const testedOtherwiseInReact: Record<string, readonly string[]> = {
  "approval-request": ["asks again when the action changes before the second press"],
  "artifact-panel": ["follows content that changes by itself, without a warning"],
  avatar: ["says the presence in words and gives each its own shape"],
  "checkbox-group": [
    "still asks for an option when the default names none that can be sent",
    "shows a controlled value again after its form is reset",
    "goes back to the default options when its form is reset",
    "counts a default that arrives late",
    "forgets a pick the app ignored when the app stops controlling the group",
  ],
  "code-block": ["reads Windows line ends as ordinary, also after an open quote"],
  combobox: ["keeps the label of a chosen item that leaves the items"],
  "command-palette": ["reads each search result once, so the first frame never mixes two searches"],
  "data-table": [
    "creates its toolbar once and fills a column added later",
    "follows rows, columns and filters that a store changes in place",
    "opens a nested row while a store removes the row before it",
    "follows nested rows that a store changes in place",
    "keeps the page, the row and the focus of a field while a person types into a store",
  ],
  dialog: ["an undefined closeOnOutsidePress keeps a changed field safe"],
  "document-editor": ["shows a change that the app adds in place"],
  form: ["follows values that the app holds in a store"],
  "icon-button": ["its tooltip loads without a warning"],
  icon: ["scales an imported icon to its size"],
  "live-view": ["follows a screen that the app changes in place"],
  locale: [
    "components use English without a provider",
    "a provider's message replaces the built-in string, and a prop still wins",
    "strings follow the provider when its messages change",
  ],
  "log-viewer": [
    "searches the text that a store writes into a line in place",
    "filters again when a store changes a filter in place",
  ],
  markdown: [
    "gives the app what PromptEditor wrote",
    "leaves the alignment of what the app draws alone",
  ],
  "otp-field": ["submits the code from the app after a form reset"],
  "prompt-editor": ["writes a prompt as the text UI SDK's token codec writes"],
  "record-list": [
    "a row that leaves a store in place leaves the selection too",
    "reads a view, views and a selection in a store without a warning",
  ],
  "reorder-list": [
    "a move keeps every row as it is when the app stores new objects",
    "follows items that a store changes in place",
  ],
  "run-timeline": ["follows a store that changes in place after it was filled again"],
  tabs: [
    "closes a tab by press or Delete, keeps focus in the list and scrolls to a tab",
    "selects the tab beside a closed one, and calls a given ref",
  ],
  "text-area": [
    "counts what the field holds when the app stops controlling it, and ignores a limit that is no number",
  ],
  "tool-call": [
    "defaultOpen sets only the initial state and reports nothing",
    "reports a user toggle through onOpenChange and still runs onToggle",
    "a controlled open returns to the prop after a toggle until the prop changes",
  ],
  "tree-select": ["stays open after a choice when its props come from one reactive object"],
  "virtual-list": ["follows rows that a store changes in place"],
  "voice-session": ["closes the sound once when the person stops while it starts"],
};

const read = (files: Record<string, string>) =>
  new Map(
    Object.entries(files).flatMap(([file, source]) =>
      basename(file) === `${basename(dirname(file))}.test.tsx`
        ? [[basename(dirname(file)), source] as const]
        : [],
    ),
  );
const solid = read(
  import.meta.glob<string>("../solid/src/*/*.test.tsx", {
    eager: true,
    query: "?raw",
    import: "default",
  }),
);
const react = read(
  import.meta.glob<string>("../react/src/*/*.test.tsx", {
    eager: true,
    query: "?raw",
    import: "default",
  }),
);
const specs = Object.keys(import.meta.glob("../core/src/specs/*.ts")).map((file) =>
  basename(file, ".ts"),
);

const titles = (source: string) =>
  Array.from(
    source.matchAll(/^ *test(?:\.(?:runIf|skipIf)\(.*?\))?\(\s*"(.*)",/gm),
    ([, title]) => title!,
  );

test("every component has a React version", () => {
  expect(specs.filter((name) => !react.has(name))).toEqual([]);
});

test("the list names only tests that React lacks", () => {
  const settled = Object.entries(testedOtherwiseInReact).flatMap(([name, listed]) => {
    const inSolid = titles(solid.get(name) ?? "");
    const inReact = titles(react.get(name) ?? "");
    return listed
      .filter((title) => !inSolid.includes(title) || inReact.includes(title))
      .map((title) => `${name}: ${title}`);
  });
  expect(settled).toEqual([]);
});

test("every React component runs the shared suite", () => {
  expect(
    specs.filter((name) => react.get(name)?.includes(`@culmen/conformance/${name}"`) === false),
  ).toEqual([]);
});

test("a test for the Solid version also runs for the React version", () => {
  const missing = Array.from(solid).flatMap(([name, source]) => {
    if (!react.has(name)) return [];
    const known = new Set([...titles(react.get(name)!), ...(testedOtherwiseInReact[name] ?? [])]);
    return titles(source)
      .filter((title) => !known.has(title))
      .map((title) => `${name}: ${title}`);
  });
  expect(missing).toEqual([]);
});
