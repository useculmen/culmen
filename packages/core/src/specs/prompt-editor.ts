import { defineSpec } from "../index.ts";

export default defineSpec({
  name: "PromptEditor",
  category: "ai",
  status: "beta",
  summary:
    "A prompt field whose value is text with atomic tokens: mentions picked after @ and commands picked after / at the start of a line, from a menu at the caret. It sends on Enter, adds a line on Shift+Enter and turns its arrow-up send icon button into a stop icon button while a reply streams, named Send and Stop. Given suggestions, it lists them as buttons above the field while nothing is typed or attached and no reply streams; choosing one fills the field with it, without sending, and puts the caret at its end. Given the earlier prompts, ArrowUp brings them back one by one, as one undo step each with the caret at the end, and ArrowDown returns through them to the draft. It can take a model choice, extra controls and files, which it checks against type, size and count limits and lists with Attachments while the app uploads them. Pasting inserts plain text, and token text such as [@Ada](mention:ada) becomes tokens; given maxPasteLength, a longer paste becomes a text file, checked like a dropped one, and the status says so once. Given a completion provider, it shows the completion the provider returns after the caret as gray ghost text once typing pauses, only while the caret is at the end of the prompt and no options are open; Tab accepts them as one undo step, Control+ArrowRight (Command+ArrowRight on macOS) one word, and Escape dismisses them. The ghost text is hidden from screen readers, which hear the completion as the field's description and once in its status. Built on UI SDK token input and trigger menu.",
  parts: {
    root: { element: "form" },
    field: { element: "div" },
    status: { element: "div" },
    suggestions: { element: "div" },
    completion: { element: "div" },
    completionText: { element: "div" },
    actions: { element: "div" },
    end: { element: "div" },
    submit: { element: "button" },
    attachments: { element: "div" },
    picker: { element: "input" },
    attach: { element: "button" },
    model: { element: "select" },
    menu: { element: "div" },
    option: { element: "div" },
    optionLabel: { element: "span" },
    optionDetail: { element: "span" },
    error: { element: "p" },
  },
  props: {
    streaming: { type: "boolean", default: false },
    disabled: { type: "boolean", default: false },
  },
  markup: {
    html: '<form class="culmen-prompt-input culmen-prompt-editor"><div class="culmen-prompt-editor__field" role="textbox" id="editor" aria-multiline="true" contenteditable="true" data-empty aria-autocomplete="list" aria-haspopup="listbox"></div><div class="culmen-prompt-editor__status" role="status" aria-live="polite" aria-atomic="true"></div><div class="culmen-prompt-input__actions"><div class="culmen-prompt-editor__end"><button class="culmen-button culmen-icon-button culmen-prompt-input__submit" type="submit" aria-label="Send" data-variant="solid" data-size="md"><span class="culmen-button__label"><svg class="culmen-icon" data-size="md" aria-hidden="true"><use href="#arrow-up"></use></svg></span></button></div></div></form>',
    slots: {},
    attributes: {
      streaming: "data-streaming",
      disabled: [
        { on: ".culmen-prompt-editor__field", name: "aria-disabled" },
        { on: ".culmen-prompt-editor__field", name: "data-disabled" },
        { on: ".culmen-prompt-input__submit", name: "disabled" },
      ],
    },
    forward: ".culmen-prompt-editor__field",
  },
  dataAttributes: [
    "data-streaming",
    "data-empty",
    "data-disabled",
    "data-token-type",
    "data-pending",
    "data-unresolved",
    "data-highlighted",
  ],
  cssVars: [
    "--culmen-prompt-editor-max-height",
    "--culmen-prompt-editor-token-bg",
    "--culmen-prompt-editor-token-fg",
  ],
  keyboard: {
    Enter:
      "send the prompt; with options open, insert the highlighted one instead; nothing while a reply streams or an input method composes",
    "Shift+Enter": "add a line",
    "@": "open mention options when they are given",
    "/": "open command options at the start of a line when they are given",
    "ArrowDown / ArrowUp":
      "move through open options; with none open, step back or forward through the earlier prompts in history when the caret is at the start (ArrowUp) or end (ArrowDown) of the prompt or an earlier prompt shows unchanged, and return to the draft after the newest; nothing while a completion shows or an input method composes",
    Tab: "insert the highlighted option; with no options open, accept the whole completion, and with none showing, move focus on",
    "Control+ArrowRight (Meta+ArrowRight on macOS)":
      "accept the next word of the completion, with the space and punctuation before it",
    Escape: "close the options, or dismiss the completion until the text changes",
    "Control+Space": "open the options closed with Escape again",
    "Backspace / Delete": "remove the token next to the caret",
    "ArrowLeft / ArrowRight": "move the caret past a token in one step",
    "Mod+Z / Shift+Mod+Z": "undo or redo an edit",
  },
  a11y: {
    role: "form",
    wcag: [
      "1.1.1",
      "1.3.1",
      "1.4.3",
      "1.4.11",
      "2.1.1",
      "2.1.2",
      "2.4.7",
      "2.5.8",
      "3.2.2",
      "3.3.1",
      "4.1.2",
      "4.1.3",
    ],
  },
  useWhen: [
    "Taking the person's next prompt in a chat with an assistant, when the prompt can mention people, files or other items, or start with a command",
  ],
  doNotUseWhen: [
    "A plain prompt with no tokens, or one where @ and / should stay text: use PromptInput, a native textarea with less code",
    "Collecting long text in a form that is not a chat: use TextArea",
  ],
});
