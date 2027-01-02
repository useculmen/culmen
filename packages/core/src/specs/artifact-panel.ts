import { artifactStatuses } from "../artifact-panel.ts";
import { defineSpec } from "../spec.ts";

const icon = (name: string, className = "") =>
  `<svg class="culmen-icon${className}" data-size="sm" aria-hidden="true"><use href="#${name}"></use></svg>`;

const iconButton = (part: string, label: string, name: string) =>
  `<button aria-label="${label}" type="button" class="culmen-button culmen-icon-button culmen-artifact-panel__${part}" data-variant="ghost" data-size="sm"><span class="culmen-button__label">${icon(name)}</span></button>`;

const action = (label: string) =>
  `<button type="button" class="culmen-button culmen-artifact-panel__action" data-variant="ghost" data-size="sm"><span class="culmen-button__label">${label}</span></button>`;

const listButton = 'type="button" aria-haspopup="menu" aria-expanded="false"';

const bar = `<div class="culmen-artifact-panel__bar"><h2 class="culmen-artifact-panel__heading"><button class="culmen-artifact-panel__switch" ${listButton}><span class="culmen-artifact-panel__title" id="title">Release notes for 2.4</span><span class="culmen-artifact-panel__position">1 of 2</span>${icon("chevrons-up-down")}</button></h2><div class="culmen-artifact-panel__actions" role="group" aria-label="Actions" data-collapsible>${action("Copy")}${action("Download")}<button class="culmen-button culmen-icon-button culmen-artifact-panel__more" data-variant="ghost" data-size="sm" aria-label="More actions" ${listButton}><span class="culmen-button__label">${icon("more-horizontal")}</span></button></div>${iconButton("close", "Close panel", "close")}</div>`;

const versions = `<div class="culmen-artifact-panel__versions" role="group" aria-label="Versions">${iconButton("step", "Previous version", "chevron-left")}<button class="culmen-button culmen-artifact-panel__version" data-variant="ghost" data-size="sm" aria-describedby="older" ${listButton}><span class="culmen-button__label">Version 2</span>${icon("chevron-down", " culmen-button__icon")}</button>${iconButton("step", "Next version", "chevron-right")}</div>`;

const views =
  '<div class="culmen-tabs culmen-artifact-panel__views" data-orientation="horizontal"><div class="culmen-tabs__list" role="tablist" aria-label="Views"><button class="culmen-tabs__tab" type="button" role="tab" id="preview-tab" aria-selected="true" aria-controls="content" tabindex="0" data-selected>Preview</button><button class="culmen-tabs__tab" type="button" role="tab" id="source-tab" aria-selected="false" tabindex="-1">Source</button></div></div>';

const older =
  '<div class="culmen-artifact-panel__older"><span class="culmen-artifact-panel__older-text" id="older">You are reading version 2. Version 3 is the newest.</span><button type="button" class="culmen-button culmen-artifact-panel__show-newest" data-variant="outline" data-size="sm"><span class="culmen-button__label">Show newest</span></button></div>';

export default defineSpec({
  name: "ArtifactPanel",
  category: "agents",
  status: "beta",
  since: "0.4",
  summary:
    "Shows what an agent made, such as a document, code, a picture or a page, beside the conversation, with its versions, its views and the app's own actions.",
  behavior: [
    "The app renders the content: children is a function that gets the id, version and view shown and runs again when one of them changes. The panel draws no HTML from an agent and takes no address to load.",
    "For a file, return a FileViewer with the view shown. It draws Markdown, HTML, PDF, CSV, code, images, video and audio, and keeps HTML from an agent away from the page.",
    "To add comments or marks, the function returns the content inside another component. It scrolls inside the panel with the content.",
    "It fills the space its parent gives it. Put it in Resizable or SplitView beside a conversation, or in a Drawer on a phone. It is a region and never traps focus.",
    "With several artifacts, the title is a button that opens a list of them. A new artifact joins the list and is announced, but never opens by itself or takes focus.",
    "The version with the highest number is the newest. An artifact opens at its newest version, or at the older one the person left it at.",
    "On the newest version the panel moves to a newer one when it arrives, unless the person has scrolled down, selected text or put focus on a control in the content. Then it stays, and a notice names the newer version with a button that shows it.",
    "Each artifact, version and view keeps its own scroll place while the panel is mounted.",
    "value, version, view and open work alone or controlled, and every change can be refused. null leaves the choice to the panel: the first artifact, the version described above and the first view.",
    'Opening another artifact also reports the version it opens at, with the reason "artifact-change". A newer version that arrives has the reason "version-added", and an artifact that leaves items has "item-removed".',
    "A screen reader hears once that a version is ready or could not be finished, and nothing while the agent writes.",
    "Two or more actions fold into one menu when the panel is narrower than 30rem. onAction gets the action and what is shown.",
    "Closing returns focus to where it was before it entered the panel, unless the app moves it.",
    "`artifactRows` from `@culmen/core/engines/runs` turns the artifacts of one run into `items`.",
  ],
  parts: {
    root: { element: "section" },
    header: { element: "header" },
    bar: { element: "div" },
    heading: { element: "h2" },
    switch: { element: "button" },
    title: { element: "span" },
    position: { element: "span" },
    actions: { element: "div" },
    action: { element: "button" },
    more: { element: "button" },
    close: { element: "button" },
    meta: { element: "div" },
    kind: { element: "span" },
    status: { element: "span" },
    versions: { element: "div" },
    step: { element: "button" },
    version: { element: "button" },
    views: { element: "div" },
    viewport: { element: "div" },
    content: { element: "div" },
    empty: { element: "p" },
    problem: { element: "p" },
    older: { element: "div" },
    olderText: { element: "span" },
    showNewest: { element: "button" },
    menu: { element: "div" },
    option: { element: "span" },
    optionDescription: { element: "span" },
  },
  props: {},
  data: {
    items: {
      type: "list",
      required: true,
      of: {
        id: {
          type: "string",
          required: true,
          holds: "What tells the artifact apart from every other",
        },
        title: { type: "string", required: true, holds: "The name of the artifact" },
        kind: {
          type: "string",
          required: true,
          holds:
            "What it is: document, code, image or page, or a word of your own to show as it is",
        },
        versions: {
          type: "list",
          required: true,
          of: {
            version: { type: "number", required: true, holds: "Its number. The highest is newest" },
            status: {
              type: "option",
              options: artifactStatuses,
              holds:
                "Whether the agent still writes it, has finished it or gave up. done when left out",
            },
            note: { type: "string", holds: "A short text for the list, such as what changed" },
          },
          holds: "Every version there is to read, in any order",
        },
        views: {
          type: "list",
          of: {
            value: { type: "string", required: true, holds: "What tells the view apart" },
            label: { type: "string", required: true, holds: "The name on its tab" },
          },
          holds:
            "Ways to look at it, such as Preview and Code. Tabs show when there are two or more",
        },
      },
      holds: "The open artifacts",
    },
    actions: {
      type: "list",
      of: {
        value: { type: "string", required: true, holds: "What tells the action apart" },
        label: { type: "string", required: true, holds: "What it does, such as Copy" },
        disabled: { type: "boolean", holds: "Whether it cannot be used now" },
      },
      holds: "What the app offers to do with the artifact shown",
    },
    empty: { type: "content", holds: "Shown when no artifact is open" },
    children: { type: "component", holds: "The content of the artifact shown" },
  },
  state: {
    value: { type: "string | null", holds: "The id of the artifact shown" },
    version: { type: "number | null", holds: "The number of the version shown" },
    view: { type: "string | null", holds: "The view shown" },
    open: { type: "boolean", holds: "Whether the panel shows" },
  },
  other: {
    onAction:
      "Runs when the person picks one of actions, with its value and the id, version and view shown",
  },
  actions: {
    show: {
      summary: "Shows an artifact, so the person sees it",
      inputs: { value: { type: "string", required: true, holds: "The id of the artifact" } },
      effect: "change",
    },
    showVersion: {
      summary: "Shows one version of the artifact",
      inputs: {
        version: { type: "number", required: true, holds: "The number of the version" },
      },
      effect: "change",
    },
    showView: {
      summary: "Shows the artifact in one of its views",
      inputs: { view: { type: "string", required: true, holds: "The value of the view" } },
      effect: "change",
    },
    close: { summary: "Closes the panel", inputs: {}, effect: "change" },
  },
  markup: {
    html: `<section class="culmen-artifact-panel" aria-labelledby="title"><header class="culmen-artifact-panel__header">${bar}<div class="culmen-artifact-panel__meta"><span class="culmen-artifact-panel__kind">Document</span>${versions}${views}</div></header><div class="culmen-artifact-panel__viewport" tabindex="0" id="content" role="tabpanel" aria-labelledby="preview-tab"><div class="culmen-artifact-panel__content">Uploads stop retrying after three attempts.</div></div>${older}<div class="culmen-live-region" aria-atomic="true" aria-live="polite"></div></section>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-status", "data-collapsible", "data-selected"],
  cssVars: [
    "--culmen-artifact-panel-bg",
    "--culmen-artifact-panel-border",
    "--culmen-artifact-panel-padding",
  ],
  keyboard: {
    Tab: "reach the list of artifacts, the actions, Close, the versions, the views, the content and the notice",
    "Enter / Space": "press the focused button, or pick the focused item in a list",
    "ArrowDown / ArrowUp":
      "open the focused list of artifacts, versions or actions and move in it, or scroll the content",
    "ArrowRight / ArrowLeft": "show the next or previous view, mirrored on a right-to-left page",
    "Home / End": "show the first or last view, or go to the first or last item in a list",
    Escape: "close an open list and return focus to its button",
  },
  a11y: {
    role: "region",
    wcag: [
      "1.3.1",
      "1.4.1",
      "1.4.3",
      "1.4.10",
      "2.1.1",
      "2.1.2",
      "2.4.3",
      "2.4.7",
      "2.5.8",
      "3.2.5",
      "4.1.2",
      "4.1.3",
    ],
  },
  searchWords: ["canvas", "preview pane"],
  useWhen: [
    "An agent makes documents, code, pictures or pages that a person reads, compares and uses beside the conversation",
    "The agent keeps changing what it made, and a person needs its versions without losing their place",
  ],
  doNotUseWhen: [
    "A short piece of code inside a response: use CodeBlock",
    "The list of files an agent changed: use FileChanges",
    "Views of a page that no agent made: use Tabs",
  ],
});
