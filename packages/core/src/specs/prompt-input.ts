import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "PromptInput",
  category: "conversation",
  status: "beta",
  summary:
    "A multi-line prompt that sends on Enter and adds a line on Shift+Enter, and can take a model choice, slash commands, mentions and file attachments.",
  behavior: [
    "The Send icon button becomes a Stop icon button while a response streams.",
    "It checks files against type, size and count limits and lists them with Attachments.",
  ],
  parts: {
    root: { element: "form" },
    field: { element: "textarea" },
    actions: { element: "div" },
    submit: { element: "button" },
    attachments: { element: "div" },
    picker: { element: "input" },
    attach: { element: "button" },
    model: { element: "select" },
    options: { element: "ul" },
    option: { element: "li" },
    optionLabel: { element: "span" },
    optionDetail: { element: "span" },
    error: { element: "p" },
  },
  props: {
    streaming: { type: "boolean", default: false },
    disabled: { type: "boolean", default: false },
  },
  markup: {
    html: '<form class="culmen-prompt-input"><textarea class="culmen-prompt-input__field" name="prompt" rows="1"></textarea><div class="culmen-prompt-input__actions"><button class="culmen-button culmen-icon-button culmen-prompt-input__submit" type="submit" aria-label="Send" data-variant="solid" data-size="md"><span class="culmen-button__label"><svg class="culmen-icon" data-size="md" aria-hidden="true"><use href="#arrow-up"></use></svg></span></button></div></form>',
    slots: {},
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
    Enter: "send the prompt, or do nothing while a response streams",
    "Shift+Enter": "add a line",
    "/ or @": "open command or mention options when they are given",
    "ArrowDown / ArrowUp": "move through open options",
    "Enter or Tab": "insert the highlighted option",
    Escape: "close the options",
  },
  a11y: {
    role: "form",
    wcag: [
      "1.1.1",
      "1.3.1",
      "2.1.1",
      "2.4.3",
      "2.4.7",
      "2.5.8",
      "3.3.1",
      "3.3.2",
      "4.1.2",
      "4.1.3",
    ],
  },
  useWhen: ["Taking the person's next prompt in a chat with an agent"],
  doNotUseWhen: [
    "Collecting a single-line value such as a name: use TextField",
    "Collecting long text in a form that is not a chat: use TextArea",
  ],
});
