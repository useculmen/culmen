"use client";

import "@culmen/css/button.css";
import "@culmen/css/comment-layer.css";
import "@culmen/css/comments.css";
import {
  commentTarget,
  createCommentPlaces,
  type CommentThread,
  type NewCommentThread,
} from "@culmen/core";
import { useMemo, useState } from "react";
import { Button } from "../button/button.tsx";
import { Comments } from "../comments/comments.tsx";
import { CommentLayer } from "./comment-layer.tsx";

export function Example() {
  const [threads, setThreads] = useState<readonly CommentThread[]>([]);
  const [newThread, setNewThread] = useState<NewCommentThread | null>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [screen, setScreen] = useState<HTMLElement | null>(null);
  const places = useMemo(() => createCommentPlaces(() => screen), [screen]);
  const add = (threadId: string, body: string) => {
    const comment = { id: crypto.randomUUID(), author: "You", mine: true, body };
    const started = newThread;
    if (started?.id === threadId) {
      setThreads((all) => [...all, { ...started, comments: [comment] }]);
      setNewThread(null);
    } else
      setThreads((all) =>
        all.map((thread) =>
          thread.id === threadId ? { ...thread, comments: [...thread.comments, comment] } : thread,
        ),
      );
  };
  return (
    <div>
      <Button onClick={() => setPicking(!picking)}>Comment</Button>
      <CommentLayer
        ref={setScreen}
        threads={threads}
        newThread={newThread}
        current={current}
        onCurrentChange={setCurrent}
        picking={picking}
        onPickingChange={setPicking}
        onPick={({ id, label }) =>
          setNewThread({ id: crypto.randomUUID(), target: id, about: label })
        }
      >
        <p {...commentTarget("late", "Late figure")}>Late: $5,400</p>
        <p {...commentTarget("paid", "Paid figure")}>Paid: $8,120</p>
      </CommentLayer>
      <Comments
        threads={threads}
        newThread={newThread}
        places={places}
        current={current}
        onCurrentChange={setCurrent}
        onAdd={({ threadId, body }) => add(threadId, body)}
        onDiscard={() => setNewThread(null)}
      />
    </div>
  );
}
