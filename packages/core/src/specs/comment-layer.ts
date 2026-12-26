import { defineSpec } from "../spec.ts";

const pin = (author: string, initials: string, label: string, isCurrent = false) =>
  `<button class="culmen-comment-layer__pin" type="button" aria-pressed="${isCurrent}"><span aria-hidden="true" role="img" aria-label="${author}" class="culmen-avatar" data-size="sm"><span class="culmen-avatar__fallback">${initials}</span></span><span class="culmen-visually-hidden">${isCurrent ? "Comment" : "Unread comment"} by ${author} on ${label}</span>${isCurrent ? "" : '<span class="culmen-comment-layer__unread"></span>'}</button>`;

const pick = (label: string) =>
  `<button class="culmen-comment-layer__pick" type="button" aria-label="Comment on ${label}"><span class="culmen-comment-layer__label">${label}</span></button>`;

export default defineSpec({
  name: "CommentLayer",
  category: "data-display",
  status: "beta",
  since: "0.7",
  summary:
    "Marks the parts of a screen that have comments, and lets a person pick any part to comment on.",
  behavior: [
    "The app says what can be picked: spread `commentTarget(id, label)` from `@culmen/core` on an element, such as a figure, a chart or a table row. The label says in words what it is. One target can stand inside another, and the innermost one under the pointer is picked.",
    "The layer draws no threads. Put Comments beside it, and give both the same `threads`, `newThread` and `current`. `createCommentPlaces` from `@culmen/core` makes the `places` that Comments needs from the `target` of each thread.",
    "Every open thread with a `target` has a pin on that target, with the picture or initials of who started it, and a dot while it is `unread`. Pressing the pin opens the thread, and pressing it again closes it. A resolved thread has a pin only while it is current.",
    "The target of the current thread, or of `newThread`, has an outline.",
    "Turn `picking` on from a button of the app, outside the layer. Focus moves to the first target in view. While it is on, the layer takes every press on the content, so nothing in the app runs by accident. The wheel still scrolls the area that a target stands in, but a finger on a target does not.",
    "`onPick` gets the id and label of the target, and picking then stops. Cancel its details to keep picking. Set `newThread` there, and the field in Comments takes focus. Escape stops picking, and focus goes back to where it was.",
    "Marks follow their targets when the content changes, scrolls or resizes. A target that is hidden, removed or scrolled out of its own scroll area shows no mark, and its thread stays in Comments. Reaching its pin with the keyboard scrolls it back into view.",
    "The app keeps the comments, and shares them between people. Keep a target's id the same between visits, because a thread finds its target by it.",
    "Targets in a frame or a shadow root cannot be picked.",
  ],
  parts: {
    root: { element: "div" },
    content: { element: "div" },
    marks: { element: "div" },
    mark: { element: "div" },
    pin: { element: "button" },
    unread: { element: "span" },
    picks: { element: "div" },
    pick: { element: "button" },
    label: { element: "span" },
  },
  props: {},
  needsApp: true,
  data: {
    children: {
      type: "components",
      required: true,
      holds: "The part of the screen that people can comment on",
    },
    threads: {
      type: "list",
      required: true,
      of: {
        id: { type: "string", required: true, holds: "What tells the thread apart" },
        target: { type: "string", holds: "The id of the target it is about" },
        resolved: { type: "boolean", holds: "Whether it is dealt with, which takes its pin away" },
        unread: { type: "boolean", holds: "Whether it has a comment the person has not seen" },
        comments: {
          type: "list",
          required: true,
          of: {
            author: { type: "string", required: true, holds: "The name of who wrote it" },
            avatar: { type: "url", loads: "image", holds: "A picture of who wrote it" },
          },
          holds: "The comments. The pin shows who wrote the first one",
        },
      },
      holds: "The threads, the same as in Comments",
    },
  },
  state: {
    current: { type: "string | null", holds: "The id of the open thread" },
    picking: { type: "boolean", holds: "Whether a press picks a target to comment on" },
  },
  actions: {
    show: {
      summary: "Opens a thread and outlines what it is about",
      inputs: { threadId: { type: "string", required: true, holds: "The id of the thread" } },
      effect: "read",
    },
    pick: {
      summary: "Starts a comment on a target",
      inputs: { id: { type: "string", required: true, holds: "The id of the target" } },
      effect: "change",
    },
  },
  other: {
    newThread: "The thread being started, whose target is marked before it is in threads",
    onPick:
      "Runs with the id and label of the target a person picks to comment on; cancel the details to keep picking",
  },
  markup: {
    html: `<div class="culmen-comment-layer"><div class="culmen-comment-layer__content"><p data-comment-target="late" data-comment-label="Late figure">Late: $5,400</p><p data-comment-target="paid" data-comment-label="Paid figure">Paid: $8,120</p></div><div class="culmen-comment-layer__marks"><div class="culmen-comment-layer__mark" data-current>${pin("Maya Chen", "MC", "Late figure", true)}</div><div class="culmen-comment-layer__mark">${pin("Ben Ito", "BI", "Paid figure")}</div></div><div class="culmen-comment-layer__picks" role="toolbar" aria-label="Pick what to comment on">${pick("Late figure")}${pick("Paid figure")}</div></div>`,
    slots: {},
    attributes: {},
  },
  dataAttributes: ["data-current", "data-hidden", "data-label-below", "data-label-end"],
  cssVars: ["--culmen-comment-layer-mark", "--culmen-comment-layer-pick"],
  keyboard: {
    Tab: "reach the content, then the pins. While picking, reach the targets",
    "Arrow keys": "while picking, go to the next or previous target",
    "Home / End": "while picking, go to the first or last target",
    "Enter / Space": "on a pin, open or close its thread. On a target, pick it",
    Escape: "stop picking",
  },
  a11y: {
    role: "none",
    wcag: ["1.4.1", "1.4.10", "1.4.11", "2.1.1", "2.4.3", "2.4.7", "2.5.3", "2.5.8", "4.1.2"],
  },
  searchWords: ["pin comments", "comment pins"],
  useWhen: [
    "People and agents comment on the parts of a screen, a dashboard or a design, right where they are",
    "A person points at what an agent should change",
  ],
  doNotUseWhen: [
    "Comments are about passages of a text: use Annotations, or DocumentEditor when the text can be edited",
    "Comments are about the steps of a plan: use PlanReview",
  ],
});
