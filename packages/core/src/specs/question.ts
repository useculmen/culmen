import { defineSpec } from "../index.ts";

const option = (value: string, label: string, detail: string) =>
  `<label class="culmen-question__option"><input class="culmen-question__input" type="radio" name="answer" value="${value}" required><span class="culmen-question__label">${label}</span><span class="culmen-question__detail">${detail}</span></label>`;

const button = (part: string, type: string, variant: string, label: string) =>
  `<button class="culmen-button culmen-question__${part}" data-variant="${variant}" data-size="sm" type="${type}"><span class="culmen-button__label">${label}</span></button>`;

export default defineSpec({
  name: "Question",
  tier: "agentic",
  status: "beta",
  summary:
    "Lets an agent stop and ask the person to choose between a few options before it carries on. One choice is required, and when several are allowed the person may also submit none.",
  parts: {
    root: { element: "form" },
    group: { element: "fieldset" },
    prompt: { element: "legend" },
    options: { element: "div" },
    option: { element: "label" },
    input: { element: "input" },
    label: { element: "span" },
    detail: { element: "span" },
    actions: { element: "div" },
    submit: { element: "button" },
    skip: { element: "button" },
  },
  props: {
    disabled: { type: "boolean", default: false },
  },
  markup: {
    html: `<form class="culmen-question"><fieldset class="culmen-question__group"><legend class="culmen-question__prompt"></legend><div class="culmen-question__options">${option("postgres", "Postgres", "Already runs in staging")}${option("sqlite", "SQLite", "No server to manage")}${option("later", "Decide later", "Keep the in-memory store for now")}</div><div class="culmen-question__actions">${button("submit", "submit", "solid", "Submit")}${button("skip", "button", "ghost", "Skip")}</div></fieldset></form>`,
    slots: { prompt: ".culmen-question__prompt" },
    attributes: { disabled: { on: ".culmen-question__group", name: "disabled" } },
  },
  dataAttributes: [],
  cssVars: ["--culmen-question-border", "--culmen-question-selected"],
  keyboard: {
    Tab: "move to the options, then to the buttons",
    "ArrowDown / ArrowUp": "move between options when only one can be chosen",
    Space: "choose the focused option",
    Enter: "submit the answer",
  },
  a11y: { role: "form", wcag: ["1.3.1", "1.4.1", "2.1.1", "3.3.2", "4.1.2"] },
  useWhen: [
    "An agent cannot continue without a choice from the person, and the likely answers are known",
  ],
  doNotUseWhen: [
    "Asking permission to run one action: use ApprovalRequest",
    "Offering optional next prompts: use Suggestions",
    "Collecting several fields: use Field controls in a form",
  ],
});
