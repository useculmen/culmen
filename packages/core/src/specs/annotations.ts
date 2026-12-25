import { defineSpec } from "../spec.ts";

const comment = (
  author: string,
  {
    agent = false,
    time,
    quote,
    body,
    settle = "Resolve",
    open = false,
  }: {
    agent?: boolean;
    time: string;
    quote: string;
    body: string;
    settle?: string;
    open?: boolean;
  },
) =>
  `<li class="culmen-annotations__item" tabindex="-1"${open ? " data-current" : ""}><div class="culmen-annotations__meta"><span class="culmen-annotations__author">${author}</span>${agent ? '<span class="culmen-annotations__agent"><svg class="culmen-icon culmen-annotations__agent-icon" data-size="sm" aria-hidden="true"><use href="#agent"></use></svg>Agent</span>' : ""}<span class="culmen-annotations__time">${time}</span></div><button class="culmen-annotations__quote" type="button"${open ? ' aria-current="true"' : ""} aria-label="Show in the text: ${quote}">${quote}</button><p class="culmen-annotations__body">${body}</p><button class="culmen-button culmen-annotations__settle" data-variant="outline" data-size="sm" type="button" aria-label="${settle} the comment by ${author}"><span class="culmen-button__label">${settle}</span></button></li>`;

export default defineSpec({
  name: "Annotations",
  category: "data-display",
  status: "beta",
  since: "0.4",
  summary:
    "Puts the comments of people and agents beside a piece of content, marks the passages they are about, and lets the person comment on what they select.",
  behavior: [
    "A passage is `start` and `end`, counted in UTF-16 units in the plain text of the content, which is its textContent. With a `quote`, the passage is found again by its words when the text before it grows or shrinks. When the words are gone, the comment says that it is outdated.",
    "The content is never changed. Passages are marked by a layer above it, so the marks also show on content with a background of its own.",
    "Selecting text shows a Comment button beside it: below the last line, else above the first, else between them. Where there is a touch screen it keeps 3rem from the selection, so it never covers a handle, and it stays away when there is no such place. The button above the comments does the same for the selection, and comments on everything when nothing is selected.",
    "Pressing the quote in a comment scrolls to its passage and marks it more strongly. Pressing a marked passage scrolls to its comment. Focus stays where it is.",
    "`onAdd`, `onResolve` and `onReopen` get ChangeDetails. The list follows `items` only, so a refused change changes nothing.",
    "What the person writes stays until its comment is in `items` and no longer `saving`. Show a new comment with `saving` right away. Until then the form says that it is saving, and Add ignores a press unless the text has changed. If it leaves `items` while it is saving, the text comes back with a message. Each passage has a draft of its own.",
    "The comments stand beside the content from a width of 44rem, and below it in less. Give the component a parent with a width of its own, because it does not widen its parent.",
    "Leave a callback out to leave its buttons out. Without `onAdd` the content is not a tab stop.",
    "When the comment that has focus is resolved or reopened, focus follows it. When it is removed, focus moves to the next one.",
    "Content in a shadow root or a frame cannot be commented on.",
  ],
  parts: {
    root: { element: "div" },
    layout: { element: "div" },
    stage: { element: "div" },
    content: { element: "div" },
    marks: { element: "div" },
    mark: { element: "span" },
    hint: { element: "p" },
    control: { element: "div" },
    panel: { element: "section" },
    header: { element: "div" },
    title: { element: "p" },
    empty: { element: "p" },
    threads: { element: "div" },
    composer: { element: "form" },
    problem: { element: "p" },
    actions: { element: "div" },
    add: { element: "button" },
    discard: { element: "button" },
    list: { element: "ol" },
    item: { element: "li" },
    meta: { element: "div" },
    author: { element: "span" },
    agent: { element: "span" },
    agentIcon: { element: "svg" },
    time: { element: "span" },
    saving: { element: "span" },
    quote: { element: "button" },
    outdated: { element: "p" },
    body: { element: "p" },
    settle: { element: "button" },
    resolved: { element: "details" },
    count: { element: "summary" },
  },
  props: {},
  needsApp: true,
  data: {
    children: {
      type: "components",
      required: true,
      holds: "The content the comments are about",
    },
    items: {
      type: "list",
      required: true,
      of: {
        id: { type: "string", required: true, holds: "What tells the comment apart" },
        author: { type: "string", required: true, holds: "The name of who wrote it" },
        body: { type: "string", required: true, holds: "The comment" },
        time: { type: "string", holds: "When it was written, as the reader should see it" },
        agent: { type: "boolean", holds: "Whether an agent wrote it" },
        start: {
          type: "number",
          holds:
            "Where its passage starts in the plain text. Leave out for a comment on everything",
        },
        end: { type: "number", holds: "Where its passage ends, one after the last character" },
        quote: { type: "string", holds: "The words of the passage, used to find it again" },
        resolved: { type: "boolean", holds: "Whether it is dealt with, which folds it away" },
        outdated: { type: "boolean", holds: "Whether what it is about has changed" },
        saving: { type: "boolean", holds: "Whether the app is still saving it" },
      },
      holds: "The comments, in the order to show them",
    },
  },
  state: {
    current: {
      type: "string | null",
      holds: "The id of the comment whose passage is marked more strongly",
    },
  },
  actions: {
    show: {
      summary: "Marks the passage of a comment more strongly and scrolls to it",
      inputs: { id: { type: "string", required: true, holds: "The id of the comment" } },
      effect: "read",
    },
    add: {
      summary: "Adds a comment, on a passage or on everything",
      inputs: {
        body: { type: "string", required: true, holds: "The comment" },
        start: { type: "number", holds: "Where the passage starts in the plain text" },
        end: { type: "number", holds: "Where the passage ends" },
        quote: { type: "string", holds: "The words of the passage" },
      },
      effect: "change",
    },
    resolve: {
      summary: "Marks a comment as dealt with",
      inputs: { id: { type: "string", required: true, holds: "The id of the comment" } },
      effect: "change",
    },
    reopen: {
      summary: "Opens a resolved comment again",
      inputs: { id: { type: "string", required: true, holds: "The id of the comment" } },
      effect: "change",
    },
  },
  other: {
    onAdd:
      "Runs with a new comment's body and, on a passage, its start, end and quote; adds the commenting controls. The app adds it to items, or cancels the details to keep the draft",
    onResolve: "Runs with the comment's id when Resolve is pressed; adds that button",
    onReopen:
      "Runs with the comment's id when Reopen is pressed; adds that button to resolved comments",
  },
  spoken: {
    "A comment is not saved": {
      says: "annotations.failed",
      priority: "next",
      level: "quiet",
    },
  },
  markup: {
    html: `<div class="culmen-annotations"><div class="culmen-annotations__layout"><div class="culmen-annotations__stage"><div class="culmen-annotations__content" role="group" aria-label="Text with comments" aria-describedby="annotations-hint" tabindex="0"><p>The job adds a column to 2 million rows.</p><p>If a batch fails, the job stops.</p></div><div class="culmen-annotations__marks" aria-hidden="true"></div><p class="culmen-annotations__hint" id="annotations-hint">Press Shift and an arrow key to select text, then Enter to comment on it.</p></div><section class="culmen-annotations__panel" aria-label="Comments"><div class="culmen-annotations__header"><p class="culmen-annotations__title">Comments</p><button class="culmen-button" data-variant="outline" data-size="sm" type="button"><span class="culmen-button__label">Comment on all</span></button></div><div class="culmen-annotations__threads" tabindex="-1"><ol class="culmen-annotations__list">${comment("Maya", { time: "10:24", quote: "2 million rows", body: "Can we do this at night?", open: true })}${comment("Review agent", { agent: true, time: "10:26", quote: "the job stops", body: "Nothing tells the team." })}</ol><details class="culmen-annotations__resolved"><summary class="culmen-annotations__count">1 resolved comment</summary><ol class="culmen-annotations__list">${comment("Tom", { time: "09:50", quote: "a batch", body: "How large is it?", settle: "Reopen" })}</ol></details></div></section></div></div>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-current"],
  cssVars: [
    "--culmen-annotations-gap",
    "--culmen-annotations-panel-inline-size",
    "--culmen-annotations-panel-max-block-size",
    "--culmen-annotations-mark",
    "--culmen-annotations-border",
  ],
  keyboard: {
    Tab: "reach the content, the Comment button of a selection, then the comments",
    "Shift+Arrow":
      "in the content, select the first block of text in view, then grow or shrink the selection",
    "ArrowUp / ArrowDown": "in the content, move the selection to the next block of text",
    Enter: "in the content, comment on the selection. On a quote, show its passage",
    Escape: "in the content, clear the selection",
    "Ctrl+Enter / Cmd+Enter": "add the comment being written",
  },
  a11y: {
    role: "region",
    wcag: [
      "1.3.1",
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
  searchWords: ["inline comments", "margin notes"],
  useWhen: [
    "People and agents discuss a document, a report or another result, and each comment is about a part of it",
    "A person reviews what an agent wrote and wants to point at what should change",
  ],
  doNotUseWhen: [
    "Reviewing the steps of a plan: use PlanReview, which takes comments on each step",
    "Keeping or undoing each change in a file: use DiffView",
    "A conversation that is not about one piece of content: use Conversation",
  ],
});
