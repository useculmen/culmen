import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "GenerativeMarkdown",
  category: "agents",
  status: "beta",
  since: "0.4",
  summary:
    "Renders an agent's Markdown with Culmen components in it, written as tags such as `<Card>`, while it streams.",
  behavior: [
    "Give the agent `generativeMarkdownGuide(specs)`, from `@culmen/core/adapters/generative-markdown`. It says how to write the tags and lists the components, in a fraction of the tokens of the A2UI catalogue.",
    'When the app already has data that the answer can show, list its paths in the guide, as in `generativeMarkdownGuide(specs, { data: { "/orders": "A row for each order: month, sales" } })`, and pass the same data as `data` or `defaultData`. The agent then writes `rows={{"@path": "/orders"}}` instead of every row.',
    "Once the response is complete, `checkGenerativeMarkdown(response, specs)` lists each tag and attribute that could not be used, and content that would not show, with its line and what to write instead. Send the messages to the agent to have it corrected. It returns the first 50, and leaves out a closing tag with no start, which shows as text. It runs on a server too, and needs the same specs as the guide. When the catalog has functions of its own, pass them all in `functions`.",
    "A field with `checks` is invalid while one fails and shows the message of the first. A Switch has no place for the message. A button with `checks` is disabled until all of its own pass.",
    "An attribute is text in quotes or a JSON value in braces. The agent's output never runs as code, so an expression such as `{1 + 1}` leaves the tag as text.",
    "Content for another place of a component goes in a part inside its tag, such as `<Card.Footer>`, or a `<Tabs.Item>` for each tab. Such a place also takes Markdown text as an attribute, and a tag in that text shows as text.",
    "A tag counts only at the start of a line or right after another tag, and only when the catalog has its component. In a sentence, a list or code it stays text, and so does a tag inside 40 others.",
    "While `streaming`, a tag that is not complete shows a placeholder, and a component that is still open shows what it holds so far. A person can use a field before the rest arrives.",
    "When a person stops the response inside a tag, the tag is left out once `streaming` is false, and what came before it stays.",
    'An input whose value is bound, as in `value={{"@path": "/email"}}`, writes to `data`. Without a `data` prop the component keeps the data itself, from `defaultData` on.',
    "When a press changes two values, `onDataChange` runs once for each, and each call starts from the `data` that the app last gave. So an app that holds `data` copies only the value at the given `path` into its newest data, with `readA2uiData` and `writeA2uiData`.",
    'A press sends an `action` message to `onMessage`. `action="buy"` is short for an event named buy, which can carry a `context` in its long form.',
    "A link to the `mention:` scheme shows as a mention, and `mention` draws it, as in Markdown. `citation` draws a link to the `cite:` scheme, and `math` and `diagram` take the libraries that draw formulas and diagrams.",
    "Images, video and audio load only as far as `media` allows, as in A2uiSurface.",
    "To let a person keep a response as a view that shows new data each time, turn it into components with `viewComponents` and save it with `createView`, both from `@culmen/core/engines/views`. Give the agent `viewGuide` in place of `generativeMarkdownGuide`, and `checkView` lists what would not stay true, such as rows that are written out.",
    "The components load when a response first uses them. Import the stylesheet of each component that the catalog lists.",
  ],
  parts: { root: { element: "div" } },
  props: {
    size: { type: ["md", "lg"], default: "md" },
    streaming: { type: "boolean", default: false },
  },
  other: {
    catalog: "The components the agent can write as tags, Culmen's catalog by default",
    data: "The data that bound inputs show and write; the component keeps it itself when left out",
    defaultData: "The data to start from when data is left out, an empty object by default",
    onDataChange:
      "Runs when the person edits a bound input, with the whole new data and then the path that changed; details.cancel() refuses it",
    onMessage: "Runs with each message for the agent, such as the action of a press",
    media:
      "Which images, video and audio load: a list of origins, or a function that returns the address to load; with neither, they show as links",
    mention: "Draws each mention, a link to the mention: scheme, from its id and label",
    citation:
      "Draws each citation, a link to the cite: scheme, from its id and label; the label in brackets when left out",
    math: 'Loads the library that draws formulas, such as () => import("temml"); without it they stay text',
    diagram:
      'Loads the library that draws mermaid fences, such as () => import("mermaid"); without it they stay code',
  },
  markup: {
    html: '<div class="culmen-a2ui-surface culmen-generative-markdown" data-surface-id="generative-markdown"><div class="culmen-prose culmen-markdown"><p>Two plans fit your team.</p></div></div>',
    slots: { children: ".culmen-markdown p" },
    attributes: {
      size: ["data-size", { on: ".culmen-markdown", name: "data-size" }],
      streaming: [
        "data-streaming",
        "aria-busy",
        { on: ".culmen-markdown", name: "data-streaming" },
        { on: ".culmen-markdown", name: "aria-busy" },
      ],
    },
  },
  dataAttributes: ["data-size", "data-streaming"],
  cssVars: ["--culmen-generative-markdown-gap"],
  keyboard: {},
  a11y: { role: "generic", wcag: ["1.3.1", "1.3.2", "1.4.3", "1.4.10", "2.4.3", "4.1.2", "4.1.3"] },
  useWhen: [
    "Showing a response that is mostly text and gains from a component here and there, such as a comparison in cards or a short form",
  ],
  doNotUseWhen: [
    "The response is only text: use Markdown, which is much smaller",
    "The agent speaks A2UI, or updates one surface with many messages: use A2uiSurface",
    "Showing HTML from an MCP server: use McpAppFrame",
  ],
});
