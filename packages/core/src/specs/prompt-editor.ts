import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "PromptEditor",
  category: "conversation",
  status: "beta",
  since: "0.3",
  summary:
    "A prompt field for a chat with an agent that turns mentions picked after @ and commands picked after / into tokens, and can take prompt templates, files, emoji, a choice of model and effort, suggestions, prompt history and inline completions.",
  behavior: [
    "In the compact layout the field and the controls share one row. The field takes the full width once the prompt needs a second line, or when the row leaves it too little room, and the draft stays that way until it is empty. In both layouts Tab reaches the field first, then the controls from start to end. The stacked layout always gives the field its own row.",
    "Send looks and reads as disabled while there is nothing to send or a file is not ready, and stays focusable. Pressing it then moves focus to the field.",
    "Files dragged over it show where they will land.",
    "Given emoji, a button opens an EmojiPicker that inserts at the caret, and typing a colon and two letters, such as :ro, offers emoji by name. Both insert the character as text. The emoji load when they are first needed.",
    "The Send icon button becomes a Stop icon button while a response streams.",
    "Given onQueue, Enter while a response streams passes the next message to the app instead of doing nothing, and a button beside Stop does the same. The app lists the messages that wait in queue, each with a button that takes it back, and a status says how many wait.",
    "Given efforts, a button beside the model picker offers how long the model thinks before it answers. Without effort it starts on the first of them. An effort that is no longer offered is neither shown nor sent.",
    "Sending, queueing and steering pass the files, the active tools, the chosen model and the effort with the message, so an app can keep them with a message that waits.",
    "A queued message can also be edited, moved and sent now, given onEditQueued, onQueueOrderChange and onSendQueued. Editing puts it in the field in one undo step, and the app takes it out of the queue. Sending now is for the app to do, with or without stopping the response.",
    "Given onSteer, a message can go into the response that streams. With onQueue as well, whileStreaming says what Enter does, Enter with Control or Command does the other, and a menu beside Stop offers both.",
    "Given tools, a plus button opens a menu with Attach files and the tools, each turned on or off. A tool that is on shows as a button beside it that turns it off.",
    "Given transcribe, a VoiceInput records a person and the text it returns goes in at the caret, with a space where one is needed. The person reads it before they send it. Text that arrives after the editor is disabled still goes in, so nothing a person said is lost.",
    "Given dictate, the words show at the caret while a person speaks, and transcribe is not used. It gets the sound in pieces and yields the whole text so far each time, so later text can correct earlier words. All of it is one undo step, except that a selected mention it replaces is taken out in a step before it. Discarding the recording takes the words out again. A person can type meanwhile: a change inside the spoken words stays, and only new words follow it. Sending ends the recording, and so does the app when it clears the prompt. When dictate fails, the words so far stay.",
    "Given improve, a button asks the app for a better version of the prompt, which shows above the field while it is written and then replaces the prompt in one undo step. Undo stays until the prompt changes. A change or a send while it is written stops it, and so does the button.",
    "Given formatting, a button shows a bar that puts Markdown marks around the selected text or in front of its lines, or takes them away. The value open shows it from the start. Its code loads when it is first shown. The marks stay in the text, and each press is one undo step.",
    "Given sendOptions, a button beside Send opens a menu of other ways to send, such as later. They are disabled while Send would do nothing: with an empty draft, or until every file is uploaded. The draft stays until the app clears it.",
    "Commands open only at the start of a line.",
    "A list of options narrows on each key. While a function looks up more, the options that are there and match stay, so Enter never picks one that does not match what was typed.",
    "Templates show in the same list after the commands. Picking one puts its text in the field in one undo step and selects its first blank, written as {{name}}, so typing fills it. A status says how many blanks are left. A prompt with blanks can still be sent; promptBlanks from @culmen/core lists them for an app that wants to check first.",
    "Suggestions show as buttons above the field while nothing is typed or attached and no response streams. Choosing one fills the field without sending and puts the caret at its end.",
    "Each earlier prompt that the arrow keys bring back is one undo step, with the caret at the end.",
    "It checks files against type, size and count limits and lists them with Attachments while the app uploads them.",
    "onSubmit gives the value, and its text with each token as [@Ada](mention:ada). To let a person edit a sent message, pass that text through promptFromText from @culmen/core and give the result to defaultValue.",
    "Pasting inserts plain text, and token text such as [@Ada](mention:ada) becomes tokens. Given maxPasteLength, a longer paste becomes a text file, checked like a dropped one, and the status says so once. Given onRemoveAttachment as well, a button on that file puts the text back in the field and takes the file out.",
    "Given formatting, pasting from a page or a document keeps its bold, links, lists, headings, code and tables as Markdown. Pasting as plain text, with Control or Command, Shift and V, leaves them out.",
    "Given a completion provider, it shows the completion as gray ghost text after the caret once typing pauses, only while the caret is at the end of the prompt and no options are open. Accepting all of it or one word is one undo step.",
    "The ghost text is hidden from screen readers, which hear the completion as the field's description and once in its status.",
  ],
  parts: {
    root: { element: "form" },
    box: { element: "div" },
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
    add: { element: "button" },
    tool: { element: "button" },
    sendQueued: { element: "button" },
    queuedMenu: { element: "button" },
    improve: { element: "button" },
    improvement: { element: "div" },
    undoImprove: { element: "button" },
    voice: { element: "div" },
    model: { element: "button" },
    effort: { element: "button" },
    emoji: { element: "button" },
    drop: { element: "div" },
    menu: { element: "div" },
    option: { element: "div" },
    optionGroup: { element: "div" },
    optionGroupLabel: { element: "div" },
    optionLabel: { element: "span" },
    optionEmoji: { element: "span" },
    optionDescription: { element: "span" },
    queue: { element: "ul" },
    queued: { element: "li" },
    queuedText: { element: "span" },
    unqueue: { element: "button" },
    queueAdd: { element: "button" },
    queueStatus: { element: "span" },
    formatting: { element: "div" },
    format: { element: "button" },
    formattingToggle: { element: "button" },
    sendOptions: { element: "button" },
    error: { element: "p" },
  },
  props: {
    layout: { type: ["compact", "stacked"], default: "compact" },
    streaming: { type: "boolean", default: false },
    disabled: { type: "boolean", default: false },
  },
  state: {
    activeTools: { type: "string[]", holds: "The ids of the tools that are on" },
  },
  data: {
    "aria-label": {
      type: "string",
      required: true,
      holds: "What to write, such as Message the assistant",
    },
    placeholder: { type: "string", holds: "Shown while the prompt is empty" },
    suggestions: { type: "list", of: "string", holds: "Prompts to offer while it is empty" },
    tools: {
      type: "list",
      of: {
        id: { type: "string", required: true, holds: "A stable id" },
        label: {
          type: "string",
          required: true,
          holds: "The name of the tool, such as Web search",
        },
        description: { type: "string", holds: "What it does, in a few words" },
      },
      holds: "What the agent may use for the next prompt",
    },
    formatting: { type: "boolean", holds: "Whether people can open a bar for Markdown formatting" },
    models: {
      type: "list",
      of: {
        value: { type: "string", required: true, holds: "The value the model stands for" },
        label: { type: "string", required: true, holds: "The name of the model" },
      },
      holds: "The models to choose from",
    },
    emoji: { type: "boolean", holds: "Whether people can pick emoji and type them by name" },
    model: { type: "string", holds: "The value of the chosen model" },
    efforts: {
      type: "list",
      of: {
        value: { type: "string", required: true, holds: "The value the effort stands for" },
        label: { type: "string", required: true, holds: "The name of the effort, such as High" },
        description: { type: "string", holds: "What it costs or is good for, in a few words" },
      },
      holds: "How long the model may think, from which the person picks one",
    },
    effort: { type: "string", holds: "The value of the chosen effort" },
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
    value: "The draft, as text and tokens in order",
    defaultValue: "The draft to start from when value is left out",
    onValueChange:
      "Runs on each change of the draft, also when sending empties it, with the reason in details; details.cancel() refuses it",
    onSubmit:
      "Runs on send while no response streams, with the value, its text and the attachments, tools, model and effort chosen",
    onStop: "Runs when the person presses Stop while a response streams",
    onQueue:
      "Runs when the person sends a message to wait while a response streams; the app adds it to queue",
    onRemoveQueued:
      "Runs when the person takes a waiting message back, with its id; the app removes it from queue",
    onEditQueued:
      "Adds Edit to each waiting message; it puts the message in the field and runs with its id, and the app removes it from queue",
    onSendQueued:
      "Adds Send now to each waiting message and runs with its id; the app does the sending",
    onQueueOrderChange:
      "Adds Move up and Move down to the waiting messages and runs with their ids in the new order",
    onSteer: "Runs when the person sends a message into the response that is streaming",
    whileStreaming:
      "What the keys that send do while a response streams when both onQueue and onSteer are given, queue by default",
    submitShortcut:
      'The keys that send: "enter", with Shift and Enter for a new line, or "mod+enter", with Enter for a new line and Ctrl or Command and Enter to send; "enter" by default',
    transcribe:
      "Adds a microphone button: gets the recording and its length in seconds and returns the text, which goes in at the caret",
    dictate:
      "Adds a microphone button that writes while the person speaks: gets the sound in pieces and yields the whole text so far; used in place of transcribe",
    improve:
      "Adds Improve prompt: gets the draft and returns a better one, at once or yielded piece by piece",
    sendOptions:
      "Other ways to send, such as later, in a menu beside Send while no response streams",
    history: "Earlier prompts, oldest first, which the arrow keys bring back",
    mentions:
      "What @ offers: a list, or a function that gets what was typed and returns a promise of options",
    commands:
      "What / offers at the start of a line: a list, or a function that gets what was typed and returns a promise of options",
    templates:
      "Whole prompts that / offers after the commands, with blanks as {{name}}: a list, or a function that gets what was typed and returns a promise of templates",
    attachments: "The files attached to the draft, which the app holds and uploads",
    accept:
      "File types that can be attached, as for a file input, such as image/*,.pdf; any file when left out",
    maxFiles:
      "Most files that can be attached at once; files past it are rejected, with no limit when left out",
    maxFileSize:
      "Largest file that can be attached, in bytes; a larger one is rejected, with no limit when left out",
    maxPasteLength:
      "Longest paste, in characters, that stays text; a longer one is attached as a text file, given onAttach",
    onAttach:
      "Lets the person pick, drop and paste files, and runs with those that pass the limits; the app adds them to attachments",
    onReject:
      "Runs when files are turned away, with each file and whether its type, size or the count was the reason; the component also says so itself",
    onRemoveAttachment:
      "Adds a remove button to each file and runs when it is pressed, with its id; the app drops it from attachments",
    onModelChange:
      "Runs when the person picks a model, with its value; details.cancel() keeps the one before",
    onEffortChange:
      "Runs when the person picks an effort, with its value; details.cancel() keeps the one before",
    submitLabel: "Accessible name of the Send button, Send by default",
    stopLabel:
      "Accessible name of the Stop button that takes the place of Send while a response streams, Stop by default",
    attachLabel: "Accessible name of the button that picks files, Attach files by default",
    modelLabel: "Accessible name of the model picker, Model by default",
    effortLabel: "Accessible name of the effort picker, Effort by default",
    removeFileLabel:
      "Gets a file name and returns the accessible name of its remove button, Remove {name} by default",
    complete: "Returns the text to offer after the caret, shown as ghost text that Tab accepts",
    completionDelay: "Pause in typing before complete is asked, in milliseconds, 250 by default",
    completionLabel:
      "Gets the offered text and returns what a screen reader hears for it, in place of the default with its Tab and Escape hint",
    start: "More controls after the built-in ones at the start of the control row",
    end: "More controls at the end of the control row, before the microphone and Send",
  },
  needsApp: true,
  spoken: {
    "Options open, or something happens to the text": {
      says: { holds: "The number of options, or what happened" },
      priority: "next",
      level: "quiet",
    },
    "Files are not accepted": {
      says: { holds: "Which files, and why" },
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: '<form class="culmen-prompt-input culmen-prompt-editor" data-layout="compact"><div class="culmen-prompt-editor__box"><div class="culmen-prompt-editor__field" role="textbox" id="editor" aria-multiline="true" enterkeyhint="send" contenteditable="true" data-empty aria-autocomplete="list" aria-haspopup="listbox"></div><div class="culmen-prompt-editor__status" role="status" aria-live="polite" aria-atomic="true"></div><div class="culmen-prompt-input__actions"><div class="culmen-prompt-editor__end"><button class="culmen-button culmen-icon-button culmen-prompt-input__submit" type="submit" aria-label="Send" aria-disabled="true" data-variant="solid" data-size="md"><span class="culmen-button__label"><svg class="culmen-icon" data-size="md" aria-hidden="true"><use href="#arrow-up"></use></svg></span></button></div></div></div></form>',
    slots: {},
    attributes: {
      layout: "data-layout",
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
    "data-layout",
    "data-multiline",
    "data-dragging",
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
      "send the prompt; with options open, insert the highlighted one instead; while a response streams, queue it given onQueue, or send it into the response given onSteer, as whileStreaming says; add a line when submitShortcut is mod+enter; nothing while an input method composes",
    "Mod+Enter":
      "send as Enter does; while a response streams and both onQueue and onSteer are given, queue the prompt when Enter sends it into the response, and the reverse; when submitShortcut is mod+enter, always send as whileStreaming says",
    "Shift+Enter": "add a line",
    "@": "open mention options when they are given",
    ":": "open emoji options after two letters when emoji is on",
    "/": "open command options at the start of a line when they are given",
    "ArrowDown / ArrowUp":
      "move through open options; with none open, step back or forward through the earlier prompts in history when the caret is at the start (ArrowUp) or end (ArrowDown) of the prompt or an earlier prompt shows unchanged, and return to the draft after the newest; ArrowUp in an empty prompt first takes back the last queued message when onEditQueued is given; nothing while a completion shows or an input method composes",
    Tab: "insert the highlighted option; with no options open, accept the whole completion, and with none showing, move focus on",
    "Control+ArrowRight (Meta+ArrowRight on macOS)":
      "accept the next word of the completion, with the space and punctuation before it",
    Escape: "close the options, or dismiss the completion until the text changes",
    "Control+Space": "open the options closed with Escape again",
    "Backspace / Delete": "remove the token next to the caret",
    "ArrowLeft / ArrowRight": "move the caret past a token in one step",
    "Mod+B / Mod+I / Mod+E": "make the selection bold, italic or code when formatting is on",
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
  searchWords: [
    "chat composer",
    "chat input",
    "message box",
    "rich prompt",
    "reasoning effort",
    "prompt template",
    "prompt library",
  ],
  useWhen: [
    "Taking the person's next prompt in a chat with an agent, when the prompt can mention people, files or other items, start with a command, or hold emoji",
  ],
  doNotUseWhen: [
    "A plain prompt with no tokens, or one where @ and / should stay text: use PromptInput, a native textarea with less code",
    "Collecting long text in a form that is not a chat: use TextArea",
  ],
});
