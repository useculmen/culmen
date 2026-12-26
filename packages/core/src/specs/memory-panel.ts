import { defineSpec } from "../spec.ts";

const iconButton = (part: string, label: string, name: string) =>
  `<button aria-label="${label}" type="button" class="culmen-button culmen-icon-button culmen-memory-panel__${part}" data-variant="ghost" data-size="sm"><span class="culmen-button__label"><svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#${name}"></use></svg></span></button>`;

export default defineSpec({
  name: "MemoryPanel",
  category: "agents",
  status: "beta",
  since: "0.4",
  summary:
    "Lists what an agent remembers about a person or a project. The person can add to it, correct it, make the agent forget it, or stop it from remembering more.",
  behavior: [
    "The list follows `items` only. `onAdd`, `onEdit` and `onForget` tell the app, which changes the items.",
    "Each part shows only with its callback, so a panel with none of them is read only.",
    "A callback may return a promise. The text stays in its field until the promise is done, and a message says when it failed. Until then the field cannot be closed. `details.cancel()` also keeps the text.",
    "Forget acts at once. Show a Toast with an undo when the app can bring the memory back.",
    "The buttons of a memory show on hover and on keyboard focus, and always where nothing hovers.",
    "After Forget, focus moves to the memory that takes its place, or to the title when none is left.",
  ],
  parts: {
    root: { element: "section" },
    header: { element: "div" },
    title: { element: "p" },
    remember: { element: "label" },
    add: { element: "button" },
    editor: { element: "form" },
    actions: { element: "div" },
    save: { element: "button" },
    cancel: { element: "button" },
    problem: { element: "p" },
    empty: { element: "p" },
    list: { element: "ul" },
    item: { element: "li" },
    text: { element: "p" },
    meta: { element: "p" },
    controls: { element: "div" },
    edit: { element: "button" },
    forget: { element: "button" },
  },
  props: {},
  needsApp: true,
  data: {
    items: {
      type: "list",
      required: true,
      of: {
        id: { type: "string", required: true, holds: "What tells the memory apart" },
        text: { type: "string", required: true, holds: "What the agent remembers" },
        source: { type: "string", holds: "Where it learned this, such as a conversation" },
        time: { type: "string", holds: "When it learned this, as the reader should see it" },
      },
      holds: "What the agent remembers, in the order to show it",
    },
    title: { type: "string", holds: "The heading, in place of the usual one" },
  },
  state: {
    remembering: { type: "boolean", holds: "Whether the agent may remember new things" },
  },
  other: {
    onAdd:
      "Adds the Add button and runs with the new text on Save; a promise keeps the field until it is done, and details.cancel() keeps the text",
    onEdit:
      "Adds a Change button to each memory and runs with its id and new text on Save; a promise keeps the field until it is done, and details.cancel() keeps the text",
    onForget:
      "Adds a Forget button to each memory and runs at once when it is pressed, with its id",
  },
  spoken: {
    "A memory is not saved": {
      says: "memoryPanel.failed",
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: `<section class="culmen-memory-panel" aria-labelledby="title"><div class="culmen-memory-panel__header"><p class="culmen-memory-panel__title" id="title" tabindex="-1">What the agent remembers</p><button type="button" class="culmen-button culmen-memory-panel__add" data-variant="outline" data-size="sm"><span class="culmen-button__label">Add</span></button></div><ul class="culmen-memory-panel__list" role="list"><li class="culmen-memory-panel__item"><p class="culmen-memory-panel__text">Prices are always without tax.</p><p class="culmen-memory-panel__meta">Invoice review · 12 March</p><div class="culmen-memory-panel__controls">${iconButton("edit", "Change: Prices are always without tax.", "edit")}${iconButton("forget", "Forget: Prices are always without tax.", "delete")}</div></li></ul></section>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: [],
  cssVars: ["--culmen-memory-panel-gap"],
  keyboard: {
    Tab: "reach the buttons of each memory",
    Escape: "leave the field without saving",
    "Control+Enter": "save",
  },
  a11y: { role: "region", wcag: ["1.3.1", "2.1.1", "2.4.3", "2.4.7", "2.5.8", "4.1.3"] },
  searchWords: ["agent memory", "saved memories"],
  useWhen: [
    "An agent keeps facts or preferences between conversations, and the person should see and control them",
  ],
  doNotUseWhen: [
    "Showing which sources a response used: use Sources",
    "Deciding what the agent may do: use PermissionRules",
  ],
});
