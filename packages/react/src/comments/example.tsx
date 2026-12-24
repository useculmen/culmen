"use client";

import "@culmen/css/comments.css";
import type { CommentThread } from "@culmen/core";
import { useState } from "react";
import { Comments } from "./comments.tsx";

export function Example() {
  const [threads, setThreads] = useState<readonly CommentThread[]>([
    {
      id: "late",
      about: "Late figure",
      comments: [{ id: "1", author: "Maya", time: "10:24", body: "Can we make this stand out?" }],
    },
  ]);
  const settle = (id: string, resolved: boolean) =>
    setThreads((all) => all.map((thread) => (thread.id === id ? { ...thread, resolved } : thread)));
  return (
    <Comments
      threads={threads}
      onAdd={({ threadId, body }) => {
        const comment = { id: crypto.randomUUID(), author: "You", time: "Now", mine: true, body };
        setThreads((all) =>
          all.map((thread) =>
            thread.id === threadId
              ? { ...thread, comments: [...thread.comments, comment] }
              : thread,
          ),
        );
      }}
      onResolve={(id) => settle(id, true)}
      onReopen={(id) => settle(id, false)}
    />
  );
}
