import type { CommentThread } from "@culmen/core";

export const commentThreads: readonly CommentThread[] = [
  {
    id: "late",
    about: "Late figure",
    comments: [
      {
        id: "stand-out",
        author: "Maya Chen",
        time: "10:24",
        body: "Can we make this stand out? It's the number people look for first.",
        reactions: [{ emoji: "👍", by: ["Ben Ito"] }],
      },
      {
        id: "missed",
        author: "Sam Reyes",
        time: "10:26",
        body: "Agreed. I missed it **twice** this week.",
        mine: true,
      },
    ],
  },
  {
    id: "chart",
    about: "Chart of money paid each month",
    unread: true,
    note: "Change to review",
    comments: [
      {
        id: "half-year",
        author: "Ben Ito",
        time: "10:31",
        body: "[@Design agent](mention:agent) can this show six months?",
      },
      {
        id: "offer",
        author: "Design agent",
        agent: true,
        time: "10:32",
        body: "It can. Here is the change.",
      },
    ],
  },
  {
    id: "title",
    about: "Page title",
    resolved: true,
    comments: [{ id: "short", author: "Ben Ito", time: "09:50", body: "Shorter, please." }],
  },
];
