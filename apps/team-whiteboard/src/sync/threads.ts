import type { CommentThread, NewCommentThread } from "@culmen/core";
import * as Y from "yjs";
import type { User } from "./people.ts";

interface SavedComment {
  id: string;
  by: string;
  author: string;
  at: number;
  body: string;
  edited?: boolean;
}

type Fields = Y.Map<unknown>;
type SavedThread = Omit<NewCommentThread, "id"> & { resolved?: boolean };

export const openThreads = (doc: Y.Doc, user: User, showTime: (at: number) => string) => {
  const threads = doc.getMap<Fields>("threads");
  const commentsOf = (id: string) => threads.get(id)?.get("comments") as Y.Map<SavedComment>;

  const read = (id: string, fields: Fields): CommentThread & { started: number } => {
    const comments = [...commentsOf(id).values()].toSorted(
      (a, b) => a.at - b.at || (a.id < b.id ? -1 : 1),
    );
    const { target, about, resolved } = fields.toJSON() as SavedThread;
    return {
      id,
      ...(target !== undefined && { target }),
      ...(about !== undefined && { about }),
      ...(resolved && { resolved }),
      started: comments[0]?.at ?? 0,
      comments: comments.map(({ id: commentId, author, at, body, edited, by }) => ({
        id: commentId,
        author,
        time: showTime(at),
        body,
        mine: by === user.id,
        ...(edited && { edited }),
      })),
    };
  };

  return {
    threads: () =>
      [...threads]
        .map(([id, fields]) => read(id, fields))
        .filter(({ comments }) => comments.length > 0)
        .toSorted((a, b) => a.started - b.started || (a.id < b.id ? -1 : 1)),
    subscribe: (listener: () => void) => {
      threads.observeDeep(listener);
      return () => threads.unobserveDeep(listener);
    },
    add: (thread: NewCommentThread, body: string) =>
      doc.transact(() => {
        if (!threads.has(thread.id)) {
          const fields: Fields = new Y.Map();
          threads.set(thread.id, fields);
          if (thread.target !== undefined) fields.set("target", thread.target);
          if (thread.about !== undefined) fields.set("about", thread.about);
          fields.set("comments", new Y.Map());
        }
        const id = crypto.randomUUID();
        const comment = { id, by: user.id, author: user.name, at: Date.now(), body };
        commentsOf(thread.id).set(id, comment);
      }),
    edit: (threadId: string, commentId: string, body: string) => {
      const comments = threads.has(threadId) ? commentsOf(threadId) : undefined;
      const comment = comments?.get(commentId);
      if (comment) comments!.set(commentId, { ...comment, body, edited: true });
    },
    remove: (threadId: string, commentId: string) => {
      if (threads.has(threadId)) commentsOf(threadId).delete(commentId);
    },
    settle: (threadId: string, resolved: boolean) =>
      void threads.get(threadId)?.set("resolved", resolved),
  };
};
