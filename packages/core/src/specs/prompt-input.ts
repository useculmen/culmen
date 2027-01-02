import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "PromptInput",
  category: "conversation",
  status: "beta",
  since: "0.1",
  summary:
    "A multi-line prompt that sends on Enter and adds a line on Shift+Enter, and can take a model choice, slash commands, mentions and file attachments.",
  behavior: [
    "Send is gray and tells screen readers that it is unavailable until there is text or a file to send.",
    "The Send icon button becomes a Stop icon button while a response streams.",
    "It checks files against type, size and count limits and lists them with Attachments.",
    "Given onQueue, Enter while a response streams passes the next message to the app instead of doing nothing, and a button beside Stop does the same. The app lists the messages that wait in queue, each with a button that takes it back, and a status says how many wait.",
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
    optionDescription: { element: "span" },
    queue: { element: "ul" },
    queued: { element: "li" },
    queuedText: { element: "span" },
    unqueue: { element: "button" },
    queueAdd: { element: "button" },
    queueStatus: { element: "span" },
    error: { element: "p" },
  },
  props: {
    streaming: { type: "boolean", default: false },
    disabled: { type: "boolean", default: false },
  },
  data: {
    "aria-label": {
      type: "string",
      required: true,
      holds: "What to write, such as Message the assistant",
    },
    placeholder: { type: "string", holds: "Shown while the prompt is empty" },
    defaultValue: { type: "string", holds: "The text it starts with" },
    attachable: { type: "boolean", holds: "Whether people can add files" },
    commands: {
      type: "list",
      of: {
        value: { type: "string", required: true, holds: "The text it puts in the prompt" },
        label: { type: "string", required: true, holds: "The visible name" },
        description: { type: "string", holds: "More about it, in a few words" },
      },
      holds: "What typing / offers",
    },
    mentions: {
      type: "list",
      of: {
        value: { type: "string", required: true, holds: "The text it puts in the prompt" },
        label: { type: "string", required: true, holds: "The visible name" },
        description: { type: "string", holds: "More about it, in a few words" },
      },
      holds: "What typing @ offers",
    },
    models: {
      type: "list",
      of: {
        value: { type: "string", required: true, holds: "The value the model stands for" },
        label: { type: "string", required: true, holds: "The name of the model" },
      },
      holds: "The models to choose from",
    },
    model: { type: "string", holds: "The value of the chosen model" },
    queue: {
      type: "list",
      of: {
        id: { type: "string", required: true, holds: "A stable id" },
        text: { type: "string", required: true, holds: "The text of the message" },
      },
      holds: "The messages that wait until the response is done, in order",
    },
  },
  other: {
    submitLabel: "Accessible name of the Send button, Send by default",
    stopLabel:
      "Accessible name of the Stop button that takes the place of Send while a response streams, Stop by default",
    accept:
      "File types that can be attached, as for a file input, such as image/*,.pdf; any file when left out",
    maxFiles:
      "Most files that can be attached at once; files past it are rejected, with no limit when left out",
    maxFileSize:
      "Largest file that can be attached, in bytes; a larger one is rejected, with no limit when left out",
    attachLabel: "Accessible name of the button that picks files, Attach files by default",
    removeFileLabel:
      "Gets a file name and returns the accessible name of its remove button, Remove {name} by default",
    optionsLabel: "Accessible name of the list of commands and mentions, Options by default",
    modelLabel: "Accessible name of the model picker, Model by default",
    onModelChange:
      "Runs when the person picks a model, with its value; details.cancel() keeps the one before",
    onValueChange:
      "Runs on each change of the text, also when sending empties it; details.cancel() refuses it",
    onSubmit:
      "Runs on send while no response streams, with the text and the files; the field and the files are then cleared",
    onReject:
      "Runs when files are turned away, with each file and whether its type, size or the count was the reason; the component also says so itself",
    onStop: "Runs when the person presses Stop while a response streams",
    onQueue:
      "Runs when the person sends a message to wait while a response streams; the app adds it to queue",
    onRemoveQueued:
      "Runs when the person takes a waiting message back, with its id; the app removes it from queue",
  },
  needsApp: true,
  spoken: {
    "Files are not accepted": {
      says: { holds: "Which files, and why" },
      priority: "next",
      level: "quiet",
    },
    "The queue grows, shrinks or changes its order": {
      says: { holds: "How many messages wait, and where one moved to" },
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: '<form class="culmen-prompt-input"><textarea class="culmen-prompt-input__field" name="prompt" rows="1" enterkeyhint="send"></textarea><div class="culmen-prompt-input__actions"><button class="culmen-button culmen-icon-button culmen-prompt-input__submit" type="submit" aria-label="Send" aria-disabled="true" data-variant="solid" data-size="md"><span class="culmen-button__label"><svg class="culmen-icon" data-size="md" aria-hidden="true"><use href="#arrow-up"></use></svg></span></button></div></form>',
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
    Enter:
      "send the prompt, or, while a response streams, add it to the queue when onQueue is given and do nothing when it is not",
    "Ctrl+Enter / Cmd+Enter": "send the prompt, as Enter does",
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
  searchWords: ["chat composer", "chat input", "message box"],
  useWhen: ["Taking the person's next prompt in a chat with an agent"],
  doNotUseWhen: [
    "Collecting a single-line value such as a name: use TextField",
    "Collecting long text in a form that is not a chat: use TextArea",
  ],
});
