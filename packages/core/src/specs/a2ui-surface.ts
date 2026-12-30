import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "A2uiSurface",
  category: "agents",
  status: "beta",
  since: "0.2",
  summary:
    "Renders an interface that an agent describes with A2UI 1.0 messages, using Culmen components for the basic catalog, and reports the person's edits and actions back.",
  behavior: [
    "While streaming, a component that has not arrived yet shows as a placeholder.",
    "Tabs load when a surface first shows them, with a placeholder until then. A dialog loads when its trigger is pointed at, focused or pressed.",
    "A field for a day is a DatePicker and a field for a time is a TimeField. Both load when a surface first shows one. A field for both is the browser's own.",
    "An image, video or audio file from the agent shows as a link until the media policy allows its URL.",
    "Text can hold simple Markdown, such as a heading, emphasis or a list.",
    "culmenCatalogs from @culmen/solid/a2ui-catalog adds Culmen's own components, taken from their specs. Each one loads when a surface first shows it. createA2uiCatalog writes the definition to send to the agent.",
    "A binding or a check can call a function that only the agent has. Each such call sends its arguments, which can hold what the person is typing, before the person submits anything. An error in a binding or a check can reveal what the person types too. So the surface sends neither unless agentFunctions is on. What the person presses is always sent.",
    "Every message for the agent goes to onMessage: actions, function calls and errors. Send what onMessage gets, and pass what the agent sends to receiveA2uiMessage.",
    "When a message holds a component that is not valid, receiveA2uiMessage leaves out only that one. The others show, an earlier version of it stays, and the reply is an error that says what to send again. A2UI's strict mode refuses the whole message. For that, call readA2uiMessage first and send its error instead.",
    "To let a person keep a screen and open it again with new data, save it as a view with `createView` from `@culmen/core/engines/views`, and draw it with `drawView`. A view holds the components, the paths of the data they show and what the person entered, and never the data. `viewGuide` tells the agent which data it can show by path, and gives it the view when the person asks for a change. An agent that speaks A2UI gets the components of `newestVersion(view)` instead, and its changed surface goes to `changeView`. Each change is a new version, and `restoreView` goes back to an earlier one.",
    "`openView` reads what the app saved, checks it and brings it up to the installed Culmen, so a view still opens after an upgrade. When the app no longer has a component or the data at a path, `drawView` puts a sentence in its place, shows the rest and lists what is missing. It does the same for a part that writes data or what the person enters into a web address, because a view from someone else could send it to them. An address that is written out, that comes from a path, or that starts with `/` and a word still works. `shareView` gives a copy without earlier versions, what was asked and what the person entered. The title and the text that the agent wrote stay in it.",
    "To keep a surface as a page of the app, pass it to a2uiSource from @culmen/core/adapters/a2ui-source with the specs from loadA2uiSpecs. It returns the source of a Solid or React component as text, with a callback for each press, and notes on what differs. The text comes from an agent, so read it before you use it. Load a2uiSource with import() when a person asks for it, because it holds a Markdown parser.",
  ],
  parts: {
    root: { element: "div" },
    card: { element: "div" },
    row: { element: "div" },
    column: { element: "div" },
    list: { element: "div" },
    text: { element: "span" },
    item: { element: "div" },
    image: { element: "img" },
    icon: { element: "svg" },
    video: { element: "video" },
    audio: { element: "audio" },
    tabs: { element: "div" },
    trigger: { element: "span" },
    choices: { element: "fieldset" },
    legend: { element: "legend" },
    error: { element: "p" },
    pending: { element: "div" },
  },
  props: { streaming: { type: "boolean", default: false } },
  other: {
    catalogs:
      "The catalogs a surface can use, by catalog id; only the A2UI basic catalog when left out",
    surface: "The surface to draw, as built from the agent's A2UI messages",
    onDataChange:
      "Runs when the person edits a bound field, with the data path and the new value, for the app to write into the surface; details.cancel() refuses it",
    onMessage:
      "Runs with each message for the agent: an action the person pressed, an error, or a call of an agent function",
    agentFunctions:
      "Lets the surface call functions of the agent and report errors before the person submits anything, which can send what they are typing; off by default",
    media:
      "Which images, video and audio load: a list of origins, or a function that returns the address to load; with neither, they show as links",
  },
  markup: {
    html: '<div class="culmen-a2ui-surface" data-surface-id="booking"><div class="culmen-card culmen-a2ui-surface__card"><div class="culmen-a2ui-surface__column"><h3 class="culmen-a2ui-surface__text" data-variant="body">Book a table</h3><div class="culmen-field"><label class="culmen-field__label" id="name-label" for="name-control">Name</label><input type="text" id="name-control" aria-labelledby="name-label" class="culmen-text-field" data-size="md"></div><label class="culmen-checkbox"><input type="checkbox" class="culmen-checkbox__input" aria-invalid="false"><span class="culmen-checkbox__label">Send me updates</span></label><div class="culmen-a2ui-surface__row" data-justify="end"><button type="button" class="culmen-button" data-variant="solid" data-size="md"><span class="culmen-button__label"><span class="culmen-a2ui-surface__text" data-variant="body">Book</span></span></button></div></div></div></div>',
    slots: {},
    attributes: { streaming: ["data-streaming", "aria-busy"] },
  },
  dataAttributes: [
    "data-surface-id",
    "data-streaming",
    "data-justify",
    "data-align",
    "data-direction",
    "data-variant",
    "data-fit",
    "data-icon",
  ],
  cssVars: ["--culmen-a2ui-surface-gap"],
  keyboard: { Tab: "move through the surface's controls in order" },
  a11y: { role: "generic", wcag: ["1.3.1", "1.4.3", "2.1.1", "2.4.3", "4.1.2"] },
  useWhen: [
    "Showing a form, card or choice that an agent generates at run time",
    "Rendering A2UI messages from an agent over any transport",
  ],
  doNotUseWhen: [
    "The interface is known at build time: compose Culmen components directly",
    "Showing the agent's text response: use Message and Markdown",
  ],
});
