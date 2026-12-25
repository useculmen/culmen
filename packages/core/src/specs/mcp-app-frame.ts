import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "McpAppFrame",
  category: "agents",
  status: "beta",
  since: "0.4",
  summary:
    "Shows an interface that an MCP server sends as HTML, an MCP App, in a sandbox, and carries messages between the app and the host.",
  behavior: [
    "The app runs in a frame of its own with no access to the page, its cookies or its storage. It may run scripts and nothing else: it cannot open windows, submit forms or move the page.",
    "The app reaches only the domains that `policy` names. With no `policy` it loads nothing from the network.",
    "Treat whatever the host gives an app as shared with the app's author. A content security policy does not stop every channel a script has, such as WebRTC. This covers the tool's input and result, `context`, and every answer to a request.",
    "The app can ask for a tool call, a resource, a link, a message or a change to the model's context only when the matching callback is set. The callback decides, so ask the person first when the request has consequences. A callback that cancels its details refuses the request.",
    "A link reaches `onLinkOpen` only when it is a web address.",
    "The app sets its own height up to `--culmen-mcp-app-frame-max-height`, and scrolls inside the frame past that. It receives the theme, the main design tokens and the locale, and hears when they change.",
    "Set `open` to false before you remove the component, so the app has a second to save its work. A change of `html`, `policy` or `sandbox` closes the app the same way and loads the new one.",
    "The sandbox page is built in and may only run scripts, whatever the app or its server asks for. This differs from the MCP Apps text, which asks for a page on another origin with `allow-same-origin`. The built-in page has no origin at all, so it needs no server and has fewer rights.",
    "A page with a strict content security policy passes that policy on to the built-in page, and the app may not start. The policy must allow `blob:` in `frame-src`. Such a page serves the text of `mcpAppSandbox([hostOrigin])` from another origin and gives its address as `sandbox`, which is the arrangement in the MCP Apps text. An address on the page's own origin is refused. Serve it from another site to keep the app in a separate browser process too.",
    "The frame shows that it failed when the app has not started after 15 seconds, and recovers when the app starts later.",
  ],
  parts: {
    root: { element: "div" },
    app: { element: "iframe" },
    status: { element: "p" },
  },
  props: {},
  state: {
    open: { type: "boolean", holds: "Whether the app is loaded and shown" },
  },
  other: {
    html: "The HTML of the MCP app, from the MCP server; a new value closes the MCP app and loads the new one",
    label: "Accessible name of the frame, such as what the MCP app is called",
    host: "Name and version of your app, which the MCP app is told",
    policy:
      "The web domains the MCP app may load from or connect to; nothing from the network when left out",
    sandbox:
      "Address of a sandbox page on another origin that serves mcpAppSandbox, in place of the built-in one; an address on the page's own origin fails",
    context:
      "Host context the MCP app receives, merged over the theme, styles and locale that the frame fills in",
    input:
      "The arguments of the tool call; once sent with streaming off, later changes are not sent",
    streaming: "Whether input is still being written, so the MCP app gets it as partial",
    result: "The result of the tool call, sent to the MCP app when it arrives or changes",
    cancelled: "Why the tool call was canceled, which tells the MCP app that it was",
    onToolCall:
      "Lets the MCP app call a tool: gets its name and arguments and returns the result; details.cancel() refuses",
    onResourceRead:
      "Lets the MCP app read a resource: gets its URI and returns the contents; details.cancel() refuses",
    onLinkOpen:
      "Lets the MCP app ask to open a web link: gets the address, and your code opens it; details.cancel() refuses",
    onMessageSend:
      "Lets the MCP app add a message from the person: gets its content blocks; details.cancel() refuses",
    onModelContextChange:
      "Lets the MCP app give the model context: gets content blocks or structured content; details.cancel() refuses",
  },
  spoken: {
    "The app did not load": { says: "mcpAppFrame.failed", priority: "next", level: "brief" },
    "The app starts to load": { says: "mcpAppFrame.loading", priority: "next", level: "full" },
  },
  markup: {
    html: '<div class="culmen-mcp-app-frame" data-state="loading"><iframe class="culmen-mcp-app-frame__app" sandbox="allow-scripts" referrerpolicy="no-referrer"></iframe><p class="culmen-mcp-app-frame__status" role="status">Loading the app</p></div>',
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-state"],
  cssVars: [
    "--culmen-mcp-app-frame-height",
    "--culmen-mcp-app-frame-max-height",
    "--culmen-mcp-app-frame-border",
    "--culmen-mcp-app-frame-bg",
  ],
  keyboard: { Tab: "move into the app and out of it again" },
  a11y: { role: "none", wcag: ["1.4.3", "2.1.2", "2.4.1", "4.1.2", "4.1.3"] },
  searchWords: ["iframe", "embedded app"],
  useWhen: [
    "Showing the interface that an MCP tool declares as its `ui://` resource, such as a chart, a map or a form made by the server's author",
  ],
  doNotUseWhen: [
    "The agent describes the interface with Culmen's own components: use A2uiSurface",
    "Showing the name, input and output of a tool call: use ToolCall",
  ],
});
