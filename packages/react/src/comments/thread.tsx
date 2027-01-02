"use client";

import { isComposingKey } from "@culmen/core/controls";
import {
  commentsMessages,
  createReplyDrafts,
  focusCommentField,
  type CommentThread,
  type ThreadComment,
} from "@culmen/core";
import type { PromptOptionSource } from "@culmen/core/engines/prompt";
import { checkIcon, undoIcon } from "@culmen/icons";
import { fromText } from "@ui-sdk/react/token-input";
import { memo, useCallback, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Badge } from "../badge/badge.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { sameProps } from "../use-kept.ts";
import { TypingIndicator } from "../typing-indicator/typing-indicator.tsx";
import { CommentField } from "./comment-field.tsx";
import { CommentItem } from "./comment.tsx";
import type { Panel } from "./panel.ts";

const focusAbout = (root: HTMLElement | null) =>
  root?.querySelector<HTMLElement>(".culmen-comments__about")?.focus({ preventScroll: true });

const Comment = memo(CommentItem, sameProps);

export interface Offers {
  reply: boolean;
  edit: boolean;
  delete: boolean;
  react: boolean;
  resolve: boolean;
  reopen: boolean;
}

export interface ThreadProps {
  panel: Panel;
  thread: CommentThread;
  isOpen: boolean;
  offers: Offers;
  mentions: PromptOptionSource | undefined;
  submitShortcut: "enter" | "mod+enter" | undefined;
}

export function Thread({ panel, thread, isOpen, offers, mentions, submitShortcut }: ThreadProps) {
  const { t } = useMessages(commentsMessages);
  const bodyId = useId();
  const root = useRef<HTMLDivElement>(null);
  const [edits] = useState(() => createReplyDrafts());
  const [editing, setEditing] = useState<string | null>(null);
  const { id, comments, note, typing } = thread;
  const isResolved = Boolean(thread.resolved);
  const about = thread.about ?? t("comments.everything");
  const author = comments[0]?.author ?? "";
  const replies = comments.length - 1;

  const startEditing = useCallback(
    (comment: ThreadComment) => {
      edits.write(comment.id, fromText(comment.body));
      flushSync(() => setEditing(comment.id));
      setTimeout(() => focusCommentField(root.current?.querySelector(".culmen-comments__edit")));
    },
    [edits],
  );
  const stopEditing = useCallback(() => {
    focusAbout(root.current);
    setEditing(null);
  }, []);
  const saveEdit = useCallback(
    (comment: string, body: string, event: Event | undefined) => {
      if (panel.edit({ threadId: id, id: comment, body }, event)) stopEditing();
    },
    [panel, id, stopEditing],
  );

  return (
    <div
      className="culmen-comments__thread"
      ref={root}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.defaultPrevented || !isOpen) return;
        if (isComposingKey(event.nativeEvent)) return;
        if (!event.currentTarget.contains(event.target as Node)) return;
        panel.close(event.nativeEvent);
        focusAbout(root.current);
      }}
    >
      <div className="culmen-comments__header">
        <button
          className="culmen-comments__about"
          type="button"
          aria-expanded={isOpen}
          aria-controls={bodyId}
          aria-label={t("comments.about", { about, author })}
          onClick={(event) => panel.toggle(id, event.nativeEvent)}
        >
          {about}
        </button>
        {thread.unread && <Badge tone="accent">{t("comments.unread")}</Badge>}
        {(isResolved ? offers.reopen : offers.resolve) && (
          <IconButton
            className="culmen-comments__settle"
            size="sm"
            icon={isResolved ? undoIcon : checkIcon}
            aria-label={t(isResolved ? "comments.reopenThread" : "comments.resolveThread", {
              author,
            })}
            onClick={(event) => panel.settle(id, isResolved, event.nativeEvent)}
          />
        )}
      </div>
      {thread.outdated && <p className="culmen-comments__outdated">{t("comments.outdated")}</p>}
      <ol className="culmen-comments__comments" id={bodyId}>
        {(isOpen ? comments : comments.slice(0, 1)).map((comment) => (
          <Comment
            key={comment.id}
            panel={panel}
            threadId={id}
            comment={comment}
            isOpen={isOpen}
            isEditing={editing === comment.id}
            canEdit={offers.edit && !isResolved}
            canDelete={offers.delete && !isResolved}
            canReact={offers.react}
            edits={edits}
            mentions={mentions}
            submitShortcut={submitShortcut}
            onEdit={startEditing}
            onSave={saveEdit}
            onStopEditing={stopEditing}
          />
        ))}
      </ol>
      {!isOpen && (replies > 0 || note) && (
        <p className="culmen-comments__more">
          {replies > 0 && <span>{t("comments.replies", { count: replies })}</span>}
          {note && <Badge tone="accent">{note}</Badge>}
        </p>
      )}
      {typing && typing.length > 0 && <TypingIndicator names={typing} />}
      {isOpen && offers.reply && !isResolved && (
        <CommentField
          id={id}
          drafts={panel.drafts}
          label={t("comments.reply")}
          placeholder={t(mentions ? "comments.replyHint" : "comments.reply")}
          submitLabel={t("comments.reply")}
          mentions={mentions}
          submitShortcut={submitShortcut}
          onSend={(body, event) => panel.send(id, body, event)}
        />
      )}
    </div>
  );
}
