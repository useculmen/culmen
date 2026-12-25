import { defineSpec } from "../spec.ts";

const item = (label: string, extra = "") =>
  `<div class="culmen-command-palette__item" role="option" aria-selected="false"${extra}>${label}</div>`;

export default defineSpec({
  name: "CommandPalette",
  category: "navigation",
  status: "beta",
  since: "0.2",
  summary:
    "A modal search over the app's commands, opened by a keyboard shortcut, that ranks commands as the user types, opens pages of sub-commands and runs the chosen one.",
  behavior: [
    "A command can lead with a decorative icon, and the other commands line up with it.",
    "Focus goes back to where it was when the palette closes. When an action opens another page, name the place to go to in finalFocus. It runs on every close, so give nothing when no action moved the person.",
    "It opens and closes with no animation, because people use it many times a day.",
    "A long list renders 50 commands at a time as people scroll or move through it. Typing searches all of them, and marks the text where a label holds it.",
    "With search, the app can add results from a server. They come after the commands that match, in the order given, and a slow answer to an old query is dropped.",
    "With model, the last row asks the app's model for actions that fit the words. The model gets the actions the app offers with operator.offer, and its answer is checked against them. The row then says what will happen, from the summaries of the actions and not from the words of the model, and nothing runs until the person chooses it. A press in the first half second after the answer shows does nothing, because it was meant for the row before it. The palette closes first, so an action with consequences can still ask for an approval. Every change can be undone in operator.changes.",
  ],
  parts: {
    root: { element: "div" },
    command: { element: "div" },
    search: { element: "div" },
    icon: { element: "svg" },
    input: { element: "input" },
    list: { element: "div" },
    group: { element: "div" },
    groupLabel: { element: "div" },
    item: { element: "div" },
    shortcut: { element: "span" },
    separator: { element: "div" },
    empty: { element: "div" },
    status: { element: "div" },
    chosen: { element: "span" },
  },
  props: {},
  data: {
    items: {
      type: "list",
      required: true,
      strings: true,
      of: {
        value: { type: "string", required: true, holds: "What onAction receives" },
        label: { type: "string", required: true, holds: "What the command says" },
        keywords: { type: "list", of: "string", holds: "More words the search matches" },
        shortcut: { type: "string", holds: "The keys that run the command, such as Ctrl+H" },
        disabled: { type: "boolean", holds: "Whether the command cannot be run" },
      },
      holds: "The commands, in order. A string stands for both value and label",
    },
    label: { type: "string", holds: "What the palette is for, for screen readers" },
    placeholder: { type: "string", holds: "Shown while nothing is typed" },
  },
  needsApp: true,
  state: {
    open: { type: "boolean", holds: "Whether the palette is open" },
    query: { type: "string", holds: "The search text" },
    pages: { type: "string[]", holds: "The values of the open sub-pages, first opened first" },
  },
  other: {
    search:
      "Finds more commands for the typed text, listed after items, on the first page only; the signal aborts when newer text is typed",
    model:
      "Adds an entry that asks a model to act on the typed words: choose picks calls from its tools, and a second press runs them",
    onAction: "Runs with the value of the chosen command, and the palette closes",
    shortcut: "The keys that open and close the palette, such as mod+k; none by default",
    inline:
      "Draws the palette where it stands in the page, not as a modal dialog; it still shows only while open",
    empty: 'Shown when no command matches; default "No results"',
    finalFocus:
      "Returns the element that gets focus when the palette closes; default the one that had it before",
  },
  spoken: {
    "A search by the app is slow or fails": {
      says: { holds: "That it loads, or that it failed" },
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: `<div class="culmen-command-palette" id="palette" role="dialog" popover="manual" aria-modal="true" aria-label="Command palette"><div class="culmen-command-palette__command"><div class="culmen-command-palette__search"><svg class="culmen-icon culmen-command-palette__icon" data-size="md" aria-hidden="true"><use href="#search"></use></svg><input class="culmen-command-palette__input" role="combobox" type="text" aria-label="Command palette" placeholder="Search commands" aria-expanded="true" aria-autocomplete="list" aria-controls="list"></div><div class="culmen-command-palette__list" role="listbox" id="list" aria-label="Command palette"><div class="culmen-command-palette__group" role="group" aria-labelledby="navigation"><div class="culmen-command-palette__group-label" id="navigation">Navigation</div><div class="culmen-command-palette__item" role="option" aria-selected="true" aria-keyshortcuts="Control+H" data-highlighted>Go home<span class="culmen-command-palette__shortcut" aria-hidden="true">Ctrl+H</span></div>${item("Open settings")}</div><div class="culmen-command-palette__separator" role="none" aria-hidden="true"></div>${item("Change theme", " data-page")}${item("Delete project", ' aria-disabled="true" data-disabled')}</div><div class="culmen-command-palette__empty" role="status" aria-live="polite" aria-atomic="true"></div></div></div>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-open", "data-highlighted", "data-disabled", "data-page"],
  cssVars: [
    "--culmen-command-palette-width",
    "--culmen-command-palette-bg",
    "--culmen-command-palette-border",
    "--culmen-command-palette-backdrop",
    "--culmen-command-palette-list-height",
  ],
  keyboard: {
    "The shortcut prop":
      "open or close the palette, such as mod+k. Over an open dialog it does nothing",
    ArrowDown: "highlight the next command",
    ArrowUp: "highlight the previous command",
    Enter: "run the highlighted command, or open its page",
    Backspace: "go back a page when the search is empty",
    Escape: "clear the text, go back a page, or close the palette on the first page",
  },
  a11y: {
    role: "dialog",
    wcag: ["1.3.1", "1.4.3", "1.4.11", "2.1.1", "2.1.2", "2.4.3", "2.4.7", "4.1.2"],
  },
  searchWords: ["command menu", "quick search", "cmd k", "spotlight", "search box"],
  useWhen: ["Power users run actions or jump to places from anywhere in the app with the keyboard"],
  doNotUseWhen: [
    "Choosing a value for a form field: use Combobox",
    "A short set of actions on one object: use Menu",
    "The app's only navigation: keep visible navigation too",
  ],
});
