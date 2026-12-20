import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "PromptInput",
  category: "ai",
  status: "beta",
  summary:
    "A multi-line prompt that sends on Enter and adds a line on Shift+Enter, whose send button becomes a stop button while a reply streams. It can take file attachments, a model choice, slash commands and mentions.",
  parts: {
    root: { element: "form" },
    field: { element: "textarea" },
    actions: { element: "div" },
    submit: { element: "button" },
    files: { element: "ul" },
    file: { element: "li" },
    fileName: { element: "span" },
    remove: { element: "button" },
    picker: { element: "input" },
    attach: { element: "button" },
    model: { element: "select" },
    suggestions: { element: "ul" },
    suggestion: { element: "li" },
    suggestionLabel: { element: "span" },
    suggestionDetail: { element: "span" },
  },
  props: {
    streaming: { type: "boolean", default: false },
    disabled: { type: "boolean", default: false },
  },
  markup: {
    html: '<form class="culmen-prompt-input"><textarea class="culmen-prompt-input__field" name="prompt" rows="1"></textarea><div class="culmen-prompt-input__actions"><button class="culmen-prompt-input__submit" type="submit"></button></div></form>',
    slots: { submitLabel: ".culmen-prompt-input__submit" },
    attributes: {
      streaming: "data-streaming",
      disabled: [
        { on: ".culmen-prompt-input__field", name: "disabled" },
        { on: ".culmen-prompt-input__submit", name: "disabled" },
      ],
    },
    forward: ".culmen-prompt-input__field",
  },
  dataAttributes: ["data-streaming"],
  cssVars: [
    "--culmen-prompt-input-bg",
    "--culmen-prompt-input-border",
    "--culmen-prompt-input-max-height",
  ],
  keyboard: {
    Enter: "send the prompt, or do nothing while a reply streams",
    "Shift+Enter": "add a line",
    "/ or @": "open command or mention suggestions when they are given",
    "ArrowDown / ArrowUp": "move through open suggestions",
    "Enter or Tab": "insert the highlighted suggestion",
    Escape: "close the suggestions",
  },
  a11y: { role: "form", wcag: ["1.3.1", "2.1.1", "2.4.7", "2.5.8", "3.3.2", "4.1.2"] },
  useWhen: ["Taking the person's next prompt in a chat with an assistant"],
  doNotUseWhen: [
    "Collecting a single-line value such as a name: use TextField",
    "Collecting long text in a form that is not a chat: use TextArea",
  ],
});
