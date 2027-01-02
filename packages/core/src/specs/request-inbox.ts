import { requestKindIcons, requestKinds, type RequestKind } from "../request-inbox.ts";
import { defineSpec } from "../spec.ts";

const row = (
  kind: RequestKind,
  word: string,
  title: string,
  { description, agent, note, blocks }: Record<"description" | "agent" | "note" | "blocks", string>,
  open: boolean,
) =>
  `<li class="culmen-request-inbox__item"><button class="culmen-request-inbox__row" type="button" tabindex="${open ? "0" : "-1"}"${open ? ' aria-current="true"' : ""}><svg class="culmen-icon culmen-request-inbox__icon" data-size="sm" aria-hidden="true"><use href="#${requestKindIcons[kind].name}"></use></svg><span class="culmen-request-inbox__content"><span class="culmen-request-inbox__title">${title}</span>${description && `<span class="culmen-request-inbox__description">${description}</span>`}<span class="culmen-request-inbox__meta"><span class="culmen-request-inbox__kind">${word}</span><span class="culmen-request-inbox__agent">${agent}</span>${note && `<span class="culmen-request-inbox__note">${note}</span>`}</span>${blocks && `<span class="culmen-request-inbox__blocks">${blocks}</span>`}</span></button></li>`;

export default defineSpec({
  name: "RequestInbox",
  category: "agents",
  status: "beta",
  since: "0.4",
  summary:
    "Lists the approvals, questions and forms that wait for a person across all agent runs, and opens the next one when the open one is gone.",
  behavior: [
    "The app renders the open request beside the inbox, with ApprovalRequest, Question or RequestForm. The inbox has no answer buttons.",
    "Rows keep the order of `items`. `requestRows` from `@culmen/core/engines/runs` puts first the request that holds up the most runs.",
    'When the open request leaves `items`, the row that followed it opens, or the last row. `onValueChange` gets the reason "item-removed", and null when no row is left. A press has the reason "item-press".',
    "When the row with keyboard focus leaves, focus moves to the row that opens in its place, or to the empty text. When a request arrives while the empty text has focus, focus moves to its row. Focus anywhere else stays where it is.",
    "New requests are read before anything else: one by its title, several by how many there are.",
    "Give `connection` the state of a connected run log: `live`, `catching-up` or `offline`. A line says so once it has lasted a second, so a short break shows nothing. It moves no focus and no row, and only going offline and coming back are announced.",
  ],
  parts: {
    root: { element: "div" },
    list: { element: "ul" },
    item: { element: "li" },
    row: { element: "button" },
    icon: { element: "svg" },
    content: { element: "span" },
    title: { element: "span" },
    description: { element: "span" },
    meta: { element: "span" },
    kind: { element: "span" },
    agent: { element: "span" },
    note: { element: "span" },
    blocks: { element: "span" },
    empty: { element: "p" },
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
          holds: "What tells the request apart from every other, across all runs",
        },
        title: { type: "string", required: true, holds: "What the agent asks" },
        kind: {
          type: "option",
          options: requestKinds,
          required: true,
          holds: "Whether the agent asks for an approval, one answer or several",
        },
        agent: { type: "string", holds: "The name of the agent that asks" },
        description: {
          type: "string",
          holds: "What the request is about, such as a command or a file",
        },
        note: { type: "string", holds: "A short text such as when the request expires" },
        blocks: { type: "number", holds: "How many runs wait for the answer" },
      },
      holds: "The open requests, the most urgent first",
    },
    empty: { type: "content", holds: "Shown when no request is open" },
  },
  state: {
    value: { type: "string | null", holds: "The id of the open request" },
  },
  other: {
    connection:
      "How the run log is connected, live by default; catching-up or offline shows a line once it has lasted a second",
  },
  actions: {
    open: {
      summary: "Opens a request, so the person sees it",
      inputs: {
        value: { type: "string", required: true, holds: "The id of the request" },
      },
      effect: "change",
    },
  },
  spoken: {
    "One request arrives": { says: "requestInbox.arrived", priority: "now", level: "quiet" },
    "Several requests arrive together": {
      says: "requestInbox.arrivedMany",
      priority: "now",
      level: "quiet",
    },
  },
  markup: {
    html: `<div class="culmen-request-inbox" role="group" aria-label="Requests for you"><ul class="culmen-request-inbox__list">${row("approval", "Approval", "Run the database migration", { description: "Adds a column to 2 million rows", agent: "Release agent", note: "Expires in 4 min", blocks: "2 runs wait for this" }, true)}${row("question", "Question", "Which region should the test use?", { description: "", agent: "Test agent", note: "", blocks: "" }, false)}</ul><div class="culmen-live-region" aria-atomic="true" aria-live="assertive"></div></div>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: [],
  cssVars: [
    "--culmen-request-inbox-gap",
    "--culmen-request-inbox-padding",
    "--culmen-request-inbox-current-bg",
  ],
  keyboard: {
    ArrowDown: "focus the next request",
    ArrowUp: "focus the previous request",
    Home: "focus the first request",
    End: "focus the last request",
    Enter: "open the focused request",
    Space: "open the focused request",
  },
  a11y: {
    role: "group",
    wcag: ["1.3.1", "1.4.1", "1.4.3", "2.1.1", "2.4.3", "2.4.7", "4.1.2", "4.1.3"],
  },
  searchWords: ["approval queue", "pending approvals"],
  useWhen: [
    "A person looks after several agents and needs one place for everything that waits for them",
    "Requests come and go on their own, because agents withdraw them or they expire",
  ],
  doNotUseWhen: [
    "Showing one request with its answer buttons: use ApprovalRequest, Question or RequestForm",
    "Showing which runs exist and how they nest: use RunTree",
    "A list of links to pages or messages: use LinkList",
    "Telling a person what happened, with nothing to decide: use NotificationCenter",
  ],
});
