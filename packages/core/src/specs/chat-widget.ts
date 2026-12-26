import { defineSpec } from "../spec.ts";

const icon = (name: string, size = "sm") =>
  `<svg class="culmen-icon" data-size="${size}" aria-hidden="true"><use href="#${name}"></use></svg>`;

const iconButton = (part: string, label: string, name: string) =>
  `<button aria-label="${label}" type="button" class="culmen-button culmen-icon-button culmen-chat-widget__${part}" data-variant="ghost" data-size="sm"><span class="culmen-button__label">${icon(name)}</span></button>`;

export default defineSpec({
  name: "ChatWidget",
  category: "conversation",
  status: "beta",
  since: "0.7",
  summary:
    "Keeps a chat one press away on every page: a round button in the bottom corner opens a panel that can grow, dock to the side of the page or shrink back to its button.",
  behavior: [
    "Render it once, near the end of the page, inside a .culmen root. It shows above the page, so no z-index of the page can cover it, and dialogs open above it.",
    "The panel takes the place of the button and does not block the page. Put a Conversation, or any screen of your own, in children and a PromptInput or PromptEditor in footer. Content that does not scroll by itself scrolls between the header and the footer.",
    "On a screen up to 40rem wide the panel covers the whole screen, keeps focus inside and stays above the on-screen keyboard. The buttons that change its place are gone there.",
    "The content is created when the panel first opens and stays while it is minimized, so a draft, the scroll place and a running response are kept.",
    "view is corner, large or side, alone or controlled. expandable adds the button for large and is on by default. dockable adds the button for side. The place a person chose stays when the panel closes and opens again.",
    "In the side view the panel takes the full height beside the page. Give the page padding-inline-end: var(--culmen-chat-widget-space), or padding-inline-start with align start, and it makes room. On a screen under 64rem wide there is no room, so the panel shows in the corner instead.",
    "unread puts a count on the button and in its name. The app counts, and sets it to 0 when the person has read the messages. A higher count is announced while the panel is closed.",
    "greeting shows a short message beside the button until the person dismisses it or opens the panel. A new text shows again. Use it to offer help. Do not open the panel by itself, because that takes focus from what the person is doing.",
    "Opening moves focus to the field in the panel, or to the panel itself on a touch screen so that no keyboard pops up. Closing returns focus to the control that opened it, or to the button.",
    "Any other control can open it: control open and set it to true. A panel that is open when the page loads does not take focus.",
    "onBack adds a back button to the header, for an app that shows a list of conversations first. When the control that had focus leaves with the old screen, focus moves to the panel. actions are the app's own buttons, such as New conversation. Two or more fold into one menu when the panel is narrow.",
    "Escape minimizes the panel in the corner and at the large size. It does nothing while the panel is docked, because it is then part of the page.",
    "Toasts at the same bottom corner move above the button. While the panel is open they show beside it, or above its footer where there is no room beside it.",
    "Set --culmen-chat-widget-inset, --culmen-chat-widget-size and the other sizes on :root. The inset moves the widget away from the edges, for example above a bottom bar.",
  ],
  parts: {
    root: { element: "div" },
    panel: { element: "div" },
    header: { element: "div" },
    back: { element: "button" },
    media: { element: "span" },
    heading: { element: "div" },
    title: { element: "h2" },
    description: { element: "p" },
    actions: { element: "div" },
    action: { element: "button" },
    more: { element: "button" },
    dock: { element: "button" },
    expand: { element: "button" },
    minimize: { element: "button" },
    body: { element: "div" },
    footer: { element: "div" },
    greeting: { element: "div" },
    greetingText: { element: "button" },
    dismiss: { element: "button" },
    launcher: { element: "button" },
    launcherLabel: { element: "span" },
    unread: { element: "span" },
  },
  props: {
    align: { type: ["end", "start"], default: "end" },
  },
  state: {
    open: { type: "boolean", holds: "Whether the panel is open" },
    view: { type: "corner | large | side", holds: "Where the open panel sits" },
  },
  other: {
    title: "Heading of the panel, which also names the launcher when there is no launcherLabel",
    description: "A line under the title, such as who answers",
    media: "Shown before the title in the header, such as an avatar",
    footer: "Stays at the bottom of the panel below the content, such as a PromptInput",
    actions:
      "The app's own header buttons, which fold into a More menu when there are two or more and the panel is narrow",
    onBack: "Adds a back button to the header and runs when it is pressed",
    expandable: "Whether the header has a button for the large view, true by default",
    dockable: "Whether the header has a button that docks the panel to the side, false by default",
    unread:
      "Number of unread messages, counted by the app and shown on the launcher, as 9+ above nine; a rise is announced while closed",
    greeting:
      "A short message beside the launcher until the person dismisses it or opens the panel; a new text shows again",
    onGreetingDismiss:
      "Runs when the person presses Dismiss on the greeting, not when they open the panel",
    launcherLabel:
      "Text shown on the launcher, which also names it; without it the launcher is only an icon",
    launcherIcon: "Icon of the launcher, a message bubble by default",
  },
  markup: {
    html: `<div class="culmen-chat-widget" popover="manual" data-align="end" data-view="corner" data-open><div class="culmen-chat-widget__panel" id="panel" role="dialog" tabindex="-1" aria-labelledby="title" aria-describedby="description"><div class="culmen-chat-widget__header"><div class="culmen-chat-widget__heading"><h2 class="culmen-chat-widget__title" id="title"></h2><p class="culmen-chat-widget__description" id="description"></p></div>${iconButton("expand", "Expand", "maximize")}${iconButton("minimize", "Minimize", "chevron-down")}</div><div class="culmen-chat-widget__body"></div><div class="culmen-chat-widget__footer"></div></div><button class="culmen-chat-widget__launcher" type="button" aria-haspopup="dialog" aria-expanded="true" aria-controls="panel">${icon("message", "md")}<span class="culmen-visually-hidden">Ask Northwind</span></button><div class="culmen-live-region" aria-atomic="true" aria-live="polite"></div></div>`,
    slots: {
      title: ".culmen-chat-widget__title",
      description: ".culmen-chat-widget__description",
      children: ".culmen-chat-widget__body",
      footer: ".culmen-chat-widget__footer",
    },
    attributes: { align: "data-align" },
  },
  dataAttributes: ["data-align", "data-view", "data-open"],
  cssVars: [
    "--culmen-chat-widget-size",
    "--culmen-chat-widget-large-size",
    "--culmen-chat-widget-side-size",
    "--culmen-chat-widget-space",
    "--culmen-chat-widget-inset",
    "--culmen-chat-widget-launcher-bg",
    "--culmen-chat-widget-launcher-fg",
    "--culmen-chat-widget-bg",
    "--culmen-chat-widget-border",
    "--culmen-chat-widget-shadow",
  ],
  keyboard: {
    "Enter / Space": "on the button, open the panel. On a control in the header, use it",
    Escape: "minimize the panel and return focus, except while it is docked",
    Tab: "move through the panel and on to the page, or wrap inside it on a phone",
  },
  a11y: {
    role: "dialog",
    wcag: [
      "1.3.1",
      "1.4.3",
      "1.4.10",
      "1.4.11",
      "2.1.1",
      "2.1.2",
      "2.4.3",
      "2.4.7",
      "2.4.11",
      "2.5.8",
      "3.2.6",
      "4.1.2",
      "4.1.3",
    ],
  },
  searchWords: ["support chat", "live chat", "help bubble", "chat launcher"],
  useWhen: [
    "People need help from an agent or a support team on any page, without leaving what they do",
    "An assistant belongs to the whole app, and a person moves it between the corner, a large panel and the side of the page",
  ],
  doNotUseWhen: [
    "The chat is the page: use Conversation with PromptEditor",
    "A panel of one screen that is always there: use SplitView or Resizable",
    "A task that blocks the page until it is done: use Dialog or Drawer",
  ],
});
