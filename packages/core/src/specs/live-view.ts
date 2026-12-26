import { defineSpec } from "../spec.ts";
import { liveViewStatuses } from "../live-view.ts";

const icon = (name: string, className: string, size: string) =>
  `<svg class="culmen-icon ${className}" data-size="${size}" aria-hidden="true"><use href="#${name}"></use></svg>`;

export default defineSpec({
  name: "LiveView",
  category: "agents",
  status: "beta",
  since: "0.4",
  summary:
    "Shows the screen an agent works on, such as a browser or a desktop, while it works. The person can take over, and give it back.",
  behavior: [
    "The app draws the screen: children is the video, canvas, picture or frame that shows it. The view opens no address by itself.",
    "While the agent has control, the screen takes no pointer, key or focus from the person. After Take over it does, so the app sends the person's input on and stops the agent.",
    "A picture, a video or a canvas as the child fits inside the screen without being cut. Set `--culmen-live-view-ratio` to the ratio of the real screen.",
    "`pointer` marks where the agent points, from 0 to 1 across and down. It moves without a new layout, and hides while the person has control.",
    "A picture says nothing to a screen reader. Give `tree` the names, roles, values and places of what the screen shows, such as the accessibility tree of a remote browser, and the view draws them as real controls over the picture. A person can then read the screen at any time, and use it by keyboard after Take over.",
    "What the person does in the tree goes out through `onScreenInput`, and the screen answers with a new `tree`. A field keeps what the person types until a second after the last key, and then shows what the tree says. `focused` is the id of the element that has focus on the real screen.",
    "Give each node the same `id` for as long as it is the same element, so focus and reading position stay when the tree changes. A dialog in the tree makes the rest of it inert, and is read out unless focus moves into it. Never put a password in `value`: set `secret`. A secret field keeps what the person typed, until the tree gives it an empty `value`.",
    "`control` works alone or controlled. A press can be refused with `details.cancel()`, for example until the agent has stopped.",
    "Only the person takes over and gives back. An agent has no action for either, so it cannot end the person's control halfway through a sign-in.",
    "Take over and Give back are the same button, so focus stays on it. A second press of a double click does nothing.",
    "When control goes back to the agent while focus is inside the screen, focus moves to the button.",
    "Take over shows only while the status is running or paused. Try again shows when it is failed and the app listens for it. A session that ends gives control back to the agent.",
    "Record each change with `control.taken` and `control.returned` in the run log of `@culmen/core/engines/runs`, so a replay shows who did what.",
  ],
  parts: {
    root: { element: "section" },
    bar: { element: "div" },
    title: { element: "p" },
    address: { element: "p" },
    control: { element: "button" },
    screen: { element: "div" },
    content: { element: "div" },
    tree: { element: "div" },
    node: { element: "div" },
    pointer: { element: "div" },
    cursor: { element: "svg" },
    status: { element: "p" },
  },
  props: {},
  needsApp: true,
  data: {
    title: { type: "string", required: true, holds: "What the screen is, such as a browser" },
    address: { type: "string", holds: "The page or window it shows now" },
    agent: { type: "string", holds: "The name of the agent that works there" },
    activity: { type: "string", holds: "What the agent does on the screen now, in a few words" },
    status: { type: "option", options: liveViewStatuses, holds: "How far the session is" },
  },
  state: {
    control: { type: '"agent" | "person"', holds: "Who works on the screen" },
  },
  other: {
    onRetry: "Adds Try again while status is failed, and runs when it is pressed",
    pointer:
      "Where the agent points, from 0 to 1 across and down, shown only while the status is running and the person has not taken over",
    tree: "What the screen shows, as roles, names, values and places, drawn as real controls over the picture for screen readers and the keyboard",
    focused: "Id of the node in tree that has focus on the real screen",
    onScreenInput:
      "Runs with what the person presses, types, checks or focuses in the tree, for the app to send on to the screen",
  },
  spoken: {
    "Control changes, or the session pauses, ends or fails": {
      says: { holds: "The status line" },
      priority: "next",
      level: "brief",
    },
    "The agent does something else": {
      says: { holds: "The activity" },
      priority: "whenever",
      level: "brief",
    },
    "A dialog opens or an alert changes in the tree": {
      says: { holds: "Its name or text" },
      priority: "next",
      level: "brief",
    },
    "A status changes in the tree": {
      says: { holds: "Its text" },
      priority: "next",
      level: "full",
    },
  },
  markup: {
    html: `<section class="culmen-live-view" aria-labelledby="title" data-status="running" data-control="agent"><div class="culmen-live-view__bar"><p class="culmen-live-view__title" id="title">Browser</p><p class="culmen-live-view__address">portal.example.com/orders</p><button type="button" class="culmen-button culmen-live-view__control" data-variant="outline" data-size="sm">${icon("takeover", "culmen-button__icon", "md")}<span class="culmen-button__label">Take over</span></button></div><div class="culmen-live-view__screen"><div class="culmen-live-view__content" inert><img alt="The order form"></div><div class="culmen-live-view__pointer" aria-hidden="true" style="--culmen-live-view-x: 0; --culmen-live-view-y: 0;">${icon("navigation", "culmen-live-view__cursor", "sm")}</div></div><p class="culmen-live-view__status" role="status" tabindex="-1">Filling in the order form</p></section>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-status", "data-control"],
  cssVars: [
    "--culmen-live-view-ratio",
    "--culmen-live-view-bg",
    "--culmen-live-view-border",
    "--culmen-live-view-pointer",
  ],
  keyboard: {
    Tab: "reach Take over, and the screen or its tree while the person has control",
    Enter: "take over or give back; in a field of the tree, send Enter to the screen",
    Escape: "in the tree, send Escape to the screen",
  },
  a11y: {
    role: "region",
    wcag: ["1.4.1", "1.4.11", "2.1.1", "2.1.2", "2.4.3", "2.4.7", "2.5.8", "4.1.3"],
  },
  searchWords: ["screen share", "browser view", "remote desktop"],
  useWhen: [
    "An agent works in a browser, a desktop or another screen, and the person wants to watch or step in",
    "A step needs the person on the same screen, such as a sign-in, a payment or a check that asks for a human",
  ],
  doNotUseWhen: [
    "The agent works on the page the person has open: use AgentPresence",
    "Showing what a command prints: use TerminalOutput",
    "Showing a file the agent made: use ArtifactPanel",
    "Going back over a run that ended: use RunTimeline",
  ],
});
