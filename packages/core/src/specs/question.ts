import { defineSpec } from "../spec.ts";

const input = (value: string, key: number) =>
  `<input class="culmen-question__input" type="radio" name="answer" value="${value}" required aria-invalid="false" aria-keyshortcuts="${key}">`;

const hint = (key: number) =>
  `<kbd class="culmen-kbd culmen-question__key" aria-hidden="true">${key}</kbd>`;

const option = (key: number, value: string, label: string, description: string) =>
  `<label class="culmen-question__option">${input(value, key)}<span class="culmen-question__label">${label}</span><span class="culmen-question__description">${description}</span>${hint(key)}</label>`;

const button = (part: string, type: string, variant: string, label: string) =>
  `<button class="culmen-button culmen-question__${part}" data-variant="${variant}" data-size="sm" type="${type}"><span class="culmen-button__label">${label}</span></button>`;

export default defineSpec({
  name: "Question",
  category: "agents",
  status: "beta",
  since: "0.3",
  summary:
    "Lets an agent stop and ask the person to choose between a few options before it carries on.",
  behavior: [
    "It can take one answer or several, an answer the person types themselves, and a note.",
    "One choice is required. When several are allowed, the person may also submit none.",
    "While focus is inside the question, the keys 1 to 9 pick the answer in that place, Other included, as a click on it does: one choice is selected, several are toggled. Each answer shows its number, and answers after the ninth get none. The keys do nothing while the person types in a text field, holds a modifier key or composes text, or while the question is disabled. Disable a question that has been answered.",
  ],
  parts: {
    root: { element: "form" },
    group: { element: "fieldset" },
    question: { element: "legend" },
    options: { element: "div" },
    option: { element: "label" },
    input: { element: "input" },
    label: { element: "span" },
    description: { element: "span" },
    key: { element: "kbd" },
    other: { element: "input" },
    note: { element: "label" },
    noteLabel: { element: "span" },
    noteInput: { element: "textarea" },
    actions: { element: "div" },
    submit: { element: "button" },
    skip: { element: "button" },
  },
  props: {
    disabled: { type: "boolean", default: false },
  },
  needsApp: true,
  data: {
    question: { type: "string", required: true, holds: "What the agent asks" },
    options: {
      type: "list",
      required: true,
      of: {
        value: { type: "string", required: true, holds: "What the app gets when it is chosen" },
        label: { type: "string", required: true, holds: "The answer" },
        description: { type: "string", holds: "What the answer means, in a few words" },
      },
      holds: "The answers to choose from, the likeliest first",
    },
    multiple: { type: "boolean", holds: "Whether the person can choose several answers" },
    allowOther: { type: "boolean", holds: "Whether the person can type an answer of their own" },
    allowNote: { type: "boolean", holds: "Whether the person can add a note" },
    submitLabel: { type: "string", holds: "The text of the button that sends the answer" },
    skipLabel: { type: "string", holds: "The text of the button that skips the question" },
  },
  other: {
    name: "Name of the options in the form data, answer by default",
    otherLabel: "Text of the option for an answer of the person's own, Other by default",
    otherAnswerLabel: "Accessible name of the field for that answer, Your answer by default",
    noteLabel: "Label of the note field, Add a note by default",
    onAnswer:
      "Runs on Submit with the chosen values, and the typed answer and note when there are any",
    onSkip: "Adds the Skip button and runs when it is pressed",
  },
  markup: {
    html: `<form class="culmen-question"><fieldset class="culmen-question__group"><legend class="culmen-question__question"></legend><div class="culmen-question__options">${option(1, "postgres", "Postgres", "Already runs in staging")}${option(2, "sqlite", "SQLite", "No server to manage")}${option(3, "later", "Decide later", "Keep the in-memory store for now")}<label class="culmen-question__option" data-other>${input("", 4)}<span class="culmen-question__label">Other</span>${hint(4)}</label><input class="culmen-text-field culmen-question__other" type="text" name="answer-other" pattern=".*\\S.*" aria-label="Your answer"></div><label class="culmen-question__note"><span class="culmen-question__note-label">Add a note</span><textarea class="culmen-text-area culmen-question__note-input" name="answer-note" rows="2"></textarea></label><div class="culmen-question__actions">${button("submit", "submit", "solid", "Submit")}${button("skip", "button", "ghost", "Skip")}</div></fieldset></form>`,
    slots: { question: ".culmen-question__question" },
    attributes: { disabled: { on: ".culmen-question__group", name: "disabled" } },
  },
  dataAttributes: ["data-other"],
  cssVars: ["--culmen-question-border", "--culmen-question-selected"],
  keyboard: {
    Tab: "move to the options, then to the buttons",
    "ArrowDown / ArrowUp": "move between options when only one can be chosen",
    "1 to 9": "pick the answer with that number",
    Space: "choose the focused option, and Other shows a field for a typed answer",
    Enter: "submit the answer, or start a new line in the note",
    "Ctrl+Enter / Cmd+Enter": "in the note, submit the answer",
  },
  a11y: { role: "form", wcag: ["1.3.1", "1.4.1", "2.1.1", "3.3.2", "4.1.2"] },
  searchWords: ["clarifying question", "multiple choice", "ask a question", "ask the user"],
  useWhen: [
    "An agent cannot continue without a choice from the person, and the likely answers are known",
    "The likely answers may not cover every case, so the person can type their own or add a note",
  ],
  doNotUseWhen: [
    "Asking permission to run one action: use ApprovalRequest",
    "Offering optional next prompts: use Suggestions",
    "Asking for several values: use RequestForm",
  ],
});
