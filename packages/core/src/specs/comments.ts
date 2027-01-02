import { defineSpec } from "../spec.ts";

const icon = (name: string, size = "sm") =>
  `<svg class="culmen-icon" data-size="${size}" aria-hidden="true"><use href="#${name}"></use></svg>`;

const iconButton = (name: string, label: string, part: string, attributes = "") =>
  `<button aria-label="${label}"${attributes} type="button" class="culmen-button culmen-icon-button ${part}" data-variant="ghost" data-size="sm"><span class="culmen-button__label">${icon(name)}</span></button>`;

const badge = (text: string) => `<span class="culmen-badge" data-tone="accent">${text}</span>`;

const view = (value: string, text: string) =>
  `<label class="culmen-segmented-control__item"><input class="culmen-segmented-control__input" type="radio" name="comments-view" value="${value}" aria-invalid="false"><span class="culmen-segmented-control__text">${text}</span></label>`;

const addReaction = iconButton(
  "emoji-add",
  "Add a reaction",
  "culmen-reactions__add",
  ' aria-expanded="false"',
);

const comment = (
  id: string,
  author: string,
  {
    initials,
    time,
    body,
    menu = "",
    reactions = "",
  }: Record<"initials" | "time" | "body", string> & { menu?: string; reactions?: string },
) =>
  `<li class="culmen-comments__comment" data-comment="${id}"><span aria-hidden="true" role="img" aria-label="${author}" class="culmen-avatar culmen-comments__avatar" data-size="sm"><span class="culmen-avatar__fallback">${initials}</span></span><div class="culmen-comments__meta"><span class="culmen-comments__author">${author}</span><span class="culmen-comments__time">${time}</span></div>${menu}<div class="culmen-comments__content"><div class="culmen-prose culmen-markdown culmen-comments__body" data-size="md"><p>${body}</p></div>${reactions && `<div class="culmen-reactions" role="group" aria-label="Reactions">${reactions}</div>`}</div></li>`;

const thread = (
  about: string,
  author: string,
  {
    id,
    open = false,
    unread = "",
    comments,
    end,
  }: { id: string; open?: boolean; unread?: string; comments: string; end: string },
) =>
  `<li class="culmen-comments__item"${open ? " data-current" : ""}><div class="culmen-comments__thread"><div class="culmen-comments__header"><button class="culmen-comments__about" type="button" aria-controls="${id}" aria-expanded="${open}" aria-label="${about}, comment by ${author}">${about}</button>${unread}${iconButton("check", `Resolve the comment by ${author}`, "culmen-comments__settle")}</div><ol class="culmen-comments__comments" id="${id}">${comments}</ol>${end}</div></li>`;

const replyField = `<div class="culmen-comments__field"><form class="culmen-prompt-input culmen-prompt-editor" data-layout="compact"><div class="culmen-prompt-editor__box"><div aria-label="Reply" class="culmen-prompt-editor__field" role="textbox" id="comments-editor" aria-multiline="true" contenteditable="true" aria-placeholder="Reply or mention with @" data-empty aria-autocomplete="list" aria-haspopup="listbox" enterkeyhint="send"></div><div class="culmen-prompt-editor__status" role="status" aria-live="polite" aria-atomic="true"></div><div class="culmen-prompt-input__actions"><div class="culmen-prompt-editor__end"><button aria-label="Reply" type="submit" class="culmen-button culmen-icon-button culmen-prompt-input__submit" data-variant="solid" data-size="md" aria-disabled="true"><span class="culmen-button__label">${icon("arrow-up", "md")}</span></button></div></div></div></form></div>`;

export default defineSpec({
  name: "Comments",
  category: "data-display",
  status: "beta",
  since: "0.6",
  summary:
    "Shows the comment threads of people and agents, each beside the thing it is about, with replies, mentions, reactions, and a way to resolve a thread.",
  behavior: [
    "A thread is about one thing in the app, such as a figure, a passage or a shape. Its `about` says in words what that is, and a thread without one is about everything.",
    "`places` says where each thing is. With it, the threads follow the order of the things on the screen, and each thread stands level with its thing while the panel is beside them. Where the panel is above or below them, the threads are a plain list. `createElementPlaces` from `@culmen/core` makes `places` for elements on a page, and `createCommentPlaces` for the targets of a CommentLayer.",
    "The current thread stands exactly level with its thing, and the threads around it move out of its way. When a thing cannot be found, its thread stays and keeps the last place it had.",
    "Give the panel a top edge level with the top of what it is about. A thread whose thing has scrolled out above the panel is cut off there.",
    "CommentLayer marks the things and lets a person pick one to comment on. An app that marks them itself shares `current` with the panel, so that pressing a mark opens its thread. Opening a thread while the panel is beside the things calls `places.reveal`, which scrolls its thing into view. Where the panel is not beside the things, a thread that the app opens scrolls into view too.",
    "Only the current thread shows its replies and the reply field. The others show their first comment, how many replies they have, and `note`, a few words about what waits there, such as a change to review.",
    "Resolved threads are in a view of their own, where they can be read and reopened but take no reply.",
    "To start a thread, set `newThread` with an id that the app makes. A field opens at its place and takes focus. `onAdd` gets that id with the comment, or the id of the thread for a reply.",
    "What a person writes stays until its comment is in `threads` and no longer `saving`. The app may change its text, as long as the comment is `mine`. When `onAdd` returns a promise that rejects, or the comment leaves while it is saving, the text comes back with a message. Each thread has a draft of its own.",
    "A mention goes out in the text as `[@Name](mention:id)`. Comments show Markdown, and `mention` draws a mention as the app likes.",
    "The person can edit and delete the comments marked `mine`. `threads` is the only source, so a refused change changes nothing.",
    "`children` gets each comment of the current thread and its thread. What it returns shows under the comment, such as a ChangeReview for a change that an agent suggests.",
    "When the thread or the button that has focus goes, focus moves to the next thread.",
    "Leave a callback out to leave its buttons out.",
  ],
  other: {
    places:
      "Where the target of each thread is, such as from createCommentPlaces, so its card lines up beside it",
    newThread:
      "A thread being started: a card with a field for its first comment shows until threads holds its id",
    submitShortcut:
      'The keys that send a comment: "enter", with Shift and Enter for a new line, or "mod+enter", with Enter for a new line and Ctrl or Command and Enter to send; "enter" by default',
    onAdd:
      "Runs with the thread id and body of a new comment or reply; adds the reply fields. Return a promise to show that it is saving; if it rejects, the text stays to send again",
    onDiscard:
      "Runs with the thread id when a person drops the comment for a new thread; the app clears newThread",
    onEdit: "Runs with the new body when a person saves an edit; adds Edit to comments marked mine",
    onDelete:
      "Runs with the thread and comment ids when a person deletes a comment; adds Delete to comments marked mine",
    onReact:
      "Runs when a person adds or takes back a reaction, with the thread and comment ids; adds the reaction controls",
    onResolve: "Runs with the thread id; adds a resolve button to open threads",
    onReopen: "Runs with the thread id; adds a reopen button to resolved threads",
    mentions: "The people offered after @ in a comment field",
    mention: "Draws a mention in a comment; default its label",
  },
  spoken: {
    "A comment could not be saved": {
      says: "comments.failed",
      priority: "next",
      level: "quiet",
    },
    "Someone else adds a comment to the current thread": {
      says: "comments.said",
      priority: "next",
      level: "brief",
    },
  },
  parts: {
    root: { element: "section" },
    view: { element: "fieldset" },
    empty: { element: "p" },
    list: { element: "ol" },
    item: { element: "li" },
    thread: { element: "div" },
    header: { element: "div" },
    about: { element: "button" },
    settle: { element: "button" },
    outdated: { element: "p" },
    comments: { element: "ol" },
    comment: { element: "li" },
    avatar: { element: "span" },
    meta: { element: "div" },
    author: { element: "span" },
    agent: { element: "span" },
    time: { element: "span" },
    edited: { element: "span" },
    saving: { element: "span" },
    menu: { element: "button" },
    content: { element: "div" },
    body: { element: "div" },
    edit: { element: "div" },
    more: { element: "p" },
    field: { element: "div" },
    fieldActions: { element: "div" },
    problem: { element: "p" },
  },
  props: {},
  needsApp: true,
  data: {
    threads: {
      type: "list",
      required: true,
      of: {
        id: { type: "string", required: true, holds: "What tells the thread apart" },
        target: { type: "string", holds: "The id of what it is about on the screen" },
        about: { type: "string", holds: "What the thread is about, in a few words" },
        note: { type: "string", holds: "What waits in the thread, shown while it is closed" },
        resolved: { type: "boolean", holds: "Whether it is dealt with" },
        outdated: { type: "boolean", holds: "Whether what it is about has changed or is gone" },
        unread: { type: "boolean", holds: "Whether it has a comment the person has not seen" },
        typing: { type: "list", of: "string", holds: "The names of those writing a reply" },
        comments: {
          type: "list",
          required: true,
          of: {
            id: { type: "string", required: true, holds: "What tells the comment apart" },
            author: { type: "string", required: true, holds: "The name of who wrote it" },
            body: { type: "string", required: true, holds: "The comment, as Markdown" },
            time: { type: "string", holds: "When it was written, as the reader should see it" },
            agent: { type: "boolean", holds: "Whether an agent wrote it" },
            avatar: { type: "url", loads: "image", holds: "A picture of who wrote it" },
            edited: { type: "boolean", holds: "Whether it changed after it was added" },
            mine: { type: "boolean", holds: "Whether the person reading wrote it" },
            saving: { type: "boolean", holds: "Whether the app is still saving it" },
            reactions: {
              type: "list",
              of: {
                emoji: { type: "string", required: true, holds: "The emoji" },
                label: { type: "string", holds: "What it means, in a word" },
                by: {
                  type: "list",
                  of: "string",
                  required: true,
                  holds: "The names of the others who gave it",
                },
                mine: { type: "boolean", holds: "Whether the person gave it too" },
              },
              holds: "The reactions to it, in order",
            },
          },
          holds: "The comment that started the thread, then its replies",
        },
      },
      holds: "The threads, in the order to show them when their places are not known",
    },
  },
  state: {
    current: { type: "string | null", holds: "The id of the open thread" },
    view: { type: '"open" | "resolved"', holds: "Which threads are shown" },
  },
  actions: {
    show: {
      summary: "Opens a thread and scrolls to what it is about",
      inputs: { threadId: { type: "string", required: true, holds: "The id of the thread" } },
      effect: "read",
    },
    add: {
      summary: "Adds a reply to a thread, or the first comment of a new one",
      inputs: {
        threadId: { type: "string", required: true, holds: "The id of the thread" },
        body: { type: "string", required: true, holds: "The comment, as Markdown" },
      },
      effect: "change",
    },
    edit: {
      summary: "Changes the text of a comment",
      inputs: {
        threadId: { type: "string", required: true, holds: "The id of the thread" },
        id: { type: "string", required: true, holds: "The id of the comment" },
        body: { type: "string", required: true, holds: "The new text" },
      },
      effect: "change",
    },
    delete: {
      summary: "Deletes a comment",
      inputs: {
        threadId: { type: "string", required: true, holds: "The id of the thread" },
        id: { type: "string", required: true, holds: "The id of the comment" },
      },
      effect: "consequential",
    },
    resolve: {
      summary: "Marks a thread as dealt with",
      inputs: { threadId: { type: "string", required: true, holds: "The id of the thread" } },
      effect: "change",
    },
    reopen: {
      summary: "Opens a resolved thread again",
      inputs: { threadId: { type: "string", required: true, holds: "The id of the thread" } },
      effect: "change",
    },
  },
  markup: {
    html: `<section class="culmen-comments" aria-label="Comments"><fieldset class="culmen-segmented-control culmen-comments__view" role="radiogroup" aria-labelledby="comments-0-label" data-size="sm" data-label-hidden><legend class="culmen-segmented-control__label" id="comments-0-label">Show comments</legend><div class="culmen-segmented-control__items">${view("open", "Open 2")}${view("resolved", "Resolved 1")}</div></fieldset><ol class="culmen-comments__list" tabindex="-1">${thread(
      "Late figure",
      "Maya Chen",
      {
        id: "comments-late",
        open: true,
        comments:
          comment("stand-out", "Maya Chen", {
            initials: "MC",
            time: "10:24",
            body: "Can we make this stand out? It's the number people look for first.",
            reactions: `<button class="culmen-reactions__reaction" type="button" aria-pressed="false" aria-label="OK, 1: Ben Ito"><span class="culmen-reactions__emoji" aria-hidden="true">👍</span></button>${addReaction}`,
          }) +
          comment("missed", "Sam Reyes", {
            initials: "SR",
            time: "10:26",
            body: "Agreed. I missed it <strong>twice</strong> this week.",
            menu: iconButton(
              "more-horizontal",
              "Actions for the comment by Sam Reyes",
              "culmen-comments__menu",
              ' aria-haspopup="menu" aria-expanded="false"',
            ),
            reactions: addReaction,
          }),
        end: replyField,
      },
    )}${thread("Chart of money paid each month", "Ben Ito", {
      id: "comments-chart",
      unread: badge("New"),
      comments: comment("half-year", "Ben Ito", {
        initials: "BI",
        time: "10:31",
        body: '<span class="culmen-markdown__mention">@Design agent</span> can this show six months?',
      }),
      end: `<p class="culmen-comments__more"><span>1 reply</span>${badge("Change to review")}</p>`,
    })}</ol></section>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-comment", "data-current", "data-beside", "data-animated", "data-clipped"],
  cssVars: [
    "--culmen-comments-gap",
    "--culmen-comments-bg",
    "--culmen-comments-current-bg",
    "--culmen-comments-border",
    "--culmen-comments-mark",
  ],
  keyboard: {
    Tab: "reach the switch between open and resolved, then each thread and its controls",
    "Enter / Space": "on the name of what a thread is about, open or close the thread",
    Enter: "in a field, send the comment, or start a new line when submitShortcut is mod+enter",
    "Ctrl+Enter / Cmd+Enter": "in a field, send the comment",
    "Shift+Enter": "in a field, start a new line",
    "@": "in a field, list who can be mentioned",
    Escape:
      "close the open thread, stop editing a comment, or discard a new comment with no text in it",
  },
  a11y: {
    role: "region",
    wcag: [
      "1.3.1",
      "1.3.2",
      "1.4.1",
      "1.4.3",
      "1.4.10",
      "2.1.1",
      "2.4.3",
      "2.4.7",
      "2.5.8",
      "4.1.2",
      "4.1.3",
    ],
  },
  searchWords: ["threads", "discussion"],
  useWhen: [
    "People and agents discuss things on a screen, in a document or on a canvas, and each thread is about one of them",
    "An agent answers a comment with a change that a person keeps or undoes in the same place",
  ],
  doNotUseWhen: [
    "Comments on passages of a text that nobody edits: use Annotations, which also finds and marks the passages",
    "Comments on the steps of a plan: use PlanReview",
    "A conversation that is not about one thing on the screen: use Conversation",
  ],
});
