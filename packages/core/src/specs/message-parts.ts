import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "MessageParts",
  category: "conversation",
  status: "beta",
  since: "0.6",
  summary:
    "Everything one message holds, drawn from its data: text, reasoning, tool calls, files and sources. Put it inside a Message.",
  behavior: [
    "It takes the `parts` of a `ChatMessage`, which every adapter in `@culmen/core` fills, and draws each with the component for its kind. Parts keep their order, except that the sources come together at the end, and a page named twice shows once.",
    "Code in the text shows as a CodeBlock, so a person can copy it. Give `code` to draw it yourself, as in Markdown.",
    "A part with nothing in it yet draws nothing, so a Message with `streaming` shows its sign of work until the first word comes.",
    "Set `plain` for a prompt, so that it shows as the person typed it and not as Markdown.",
    "A tool call shows its input, output, files and error when it is opened. JSON is indented, with every number and key as the agent sent it. Give `toolCall` to draw a call yourself, for example with ApprovalRequest while it waits for a person.",
    "Two or more tool calls in a row fold into the line of a ToolCallGroup, and open from there. A call that waits for a person stays in view, and so does the call of yours that `toolCall` draws for it. A call that a person has open, or has the focus in, stays in view too when more calls join it.",
    "A message holds no times, so the line says how long the calls took only when `toolCallDuration` gives it. It gets the calls of one line. `toolCallDuration` from `@culmen/core/engines/runs` works it out from a run log.",
    'A picture, a sound or a video that comes with its data, in a `data:` or `blob:` address, shows in place. One from any other address, the app\'s own included, is a link until `media` allows it, because loading it tells its server who reads the message. This is so for the files of an agent and of a person. Give `media` a list of origins, such as `["https://files.example.com"]`, or a function that gets the address and the kind and returns the address to load, for example through your own proxy.',
    "Give a picture or a video its `width` and `height` in pixels, when the app knows them. Its place is then kept while it loads, so the text under it does not move, and a picture far from view loads only when a person gets near it.",
    "Any other file is a link, and so is a picture that does not load. With `onOpenFile`, pressing a picture or a file calls the app, for example to open a MediaViewer. An address that could run code is never used.",
  ],
  parts: {
    root: { element: "div" },
    text: { element: "p" },
    image: { element: "img" },
    video: { element: "video" },
    open: { element: "button" },
    file: { element: "a" },
    name: { element: "span" },
    error: { element: "p" },
  },
  props: {},
  other: {
    parts: "The parts of one message, in order, such as the parts of a ChatMessage",
    plain: "Shows text parts as typed and not as Markdown, for a prompt",
    toolCall: "Draws a tool call in place of the default ToolCall",
    toolCallDuration:
      "Returns how many seconds the tool calls of one group took, shown on its line once all have ended",
    media:
      "Which images, video and audio from other addresses load: a list of origins, or a function that returns the address to load; with neither, they show as links",
    onOpenFile:
      "Runs with a file's id when a picture or a file is pressed, in place of following its link",
  },
  markup: {
    html: '<div class="culmen-message-parts"><div class="culmen-tool-call-group" data-status="done"><div class="culmen-tool-call-group__call"><details class="culmen-tool-call" data-status="done" data-quiet=""><summary class="culmen-tool-call__summary"><span class="culmen-tool-call__tool">read_file</span><svg class="culmen-icon culmen-tool-call__icon" data-size="sm" aria-hidden="true"><use href="#success"></use></svg><span class="culmen-tool-call__status" role="status">Done</span></summary><div class="culmen-tool-call__body"><figure class="culmen-code-block" data-wrap=""><figcaption class="culmen-code-block__header"><span class="culmen-code-block__file">Input</span><span class="culmen-code-block__language"></span><button aria-label="Copy" type="button" class="culmen-button culmen-icon-button culmen-code-block__copy" data-variant="ghost" data-size="sm"><span class="culmen-button__label"><svg class="culmen-icon" data-size="sm" aria-hidden="true"><use href="#copy"></use></svg></span></button></figcaption><pre class="culmen-code-block__pre" tabindex="0"><code class="culmen-code-block__code"><span class="culmen-code-block__line" data-line="1">src/upload.ts</span></code></pre><span class="culmen-code-block__status" role="status"></span></figure></div></details></div></div><div class="culmen-prose culmen-markdown" data-size="md"><p>The client waits before each attempt.</p></div><a class="culmen-message-parts__file" target="_blank" rel="noreferrer" href="https://a.example/log"><span class="culmen-file-preview" aria-hidden="true"><svg class="culmen-icon" data-size="lg" aria-hidden="true"><use href="#file-type-log"></use></svg></span><span class="culmen-message-parts__name">upload.log</span></a><details class="culmen-sources" open=""><summary class="culmen-sources__summary">Used 1 source</summary><ol class="culmen-sources__list"><li class="culmen-sources__item"><a class="culmen-sources__link" rel="noreferrer" href="https://a.example/guide"><span class="culmen-sources__title">Retry guide</span><span class="culmen-sources__host">a.example</span></a></li></ol></details></div>',
    slots: {},
    attributes: {},
  },
  dataAttributes: [],
  cssVars: ["--culmen-message-parts-gap", "--culmen-message-parts-media-size"],
  keyboard: { Tab: "move between the tool calls, files and links" },
  a11y: { role: "none", wcag: ["1.1.1", "1.3.1", "1.4.3", "1.4.10", "2.1.1", "2.4.4", "2.5.8"] },
  useWhen: [
    "Showing the messages of an agent or a model as an adapter gives them, without choosing a component for each part",
  ],
  doNotUseWhen: [
    "The message is only text: put Markdown or the text itself in Message",
    "Showing the files a person adds before sending: use Attachments",
  ],
});
