"use client";

import { commentsMessages, type ReplyDrafts, type ThreadComment } from "@culmen/core";
import type { PromptOptionSource } from "@culmen/core/engines/prompt";
import type { MarkdownMention } from "@culmen/core/markdown";
import { agentIcon, deleteIcon, editIcon } from "@culmen/icons";
import { use } from "react";
import { Avatar } from "../avatar/index.ts";
import { Button } from "../button/button.tsx";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Markdown } from "../markdown/markdown.tsx";
import { ActionMenu } from "../menu/action-menu.tsx";
import type { MenuAction } from "../menu/types.ts";
import { Reactions } from "../reactions/reactions.tsx";
import { CommentField } from "./comment-field.tsx";
import { GivenChildren, GivenMention } from "./given.ts";
import type { Panel } from "./panel.ts";
import type { CommentAddress } from "./types.ts";

function Mention({ mention }: { mention: MarkdownMention }) {
  return (
    use(GivenMention)?.(mention) ?? (
      <span className="culmen-markdown__mention">{mention.label}</span>
    )
  );
}

const drawMention = (mention: MarkdownMention) => <Mention mention={mention} />;

function Extra({ threadId, id }: CommentAddress) {
  const given = use(GivenChildren);
  const thread = given?.threads.find((one) => one.id === threadId);
  const comment = thread?.comments.find((one) => one.id === id);
  return given && thread && comment ? given.draw(comment, thread) : null;
}

export interface CommentItemProps {
  panel: Panel;
  threadId: string;
  comment: ThreadComment;
  isOpen: boolean;
  isEditing: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canReact: boolean;
  edits: ReplyDrafts;
  mentions: PromptOptionSource | undefined;
  submitShortcut: "enter" | "mod+enter" | undefined;
  onEdit: (comment: ThreadComment) => void;
  onSave: (id: string, body: string, event: Event | undefined) => void;
  onStopEditing: () => void;
}

export function CommentItem({
  panel,
  threadId,
  comment,
  isOpen,
  isEditing,
  canEdit,
  canDelete,
  canReact,
  edits,
  mentions,
  submitShortcut,
  onEdit,
  onSave,
  onStopEditing,
}: CommentItemProps) {
  const { t } = useMessages(commentsMessages);
  const { id, author, body, reactions = [] } = comment;
  const isOwn = comment.mine && !comment.saving;
  const actions: MenuAction[] = [];
  if (isOwn && canEdit)
    actions.push({
      id: "edit",
      label: t("comments.edit"),
      icon: editIcon,
      onSelect: () => onEdit(comment),
    });
  if (isOwn && canDelete)
    actions.push({
      id: "delete",
      label: t("comments.delete"),
      icon: deleteIcon,
      onSelect: (event) => panel.remove({ threadId, id }, event),
    });
  return (
    <li className="culmen-comments__comment" data-comment={id}>
      <Avatar
        className="culmen-comments__avatar"
        name={author}
        src={comment.avatar}
        size="sm"
        aria-hidden="true"
      />
      <div className="culmen-comments__meta">
        <span className="culmen-comments__author">{author}</span>
        {comment.agent && (
          <span className="culmen-comments__agent">
            <Icon icon={agentIcon} size="sm" decorative />
            {t("comments.agent")}
          </span>
        )}
        {comment.time && <span className="culmen-comments__time">{comment.time}</span>}
        {comment.edited && <span className="culmen-comments__edited">{t("comments.edited")}</span>}
        {comment.saving && <span className="culmen-comments__saving">{t("comments.saving")}</span>}
      </div>
      {isOpen && actions.length > 0 && (
        <ActionMenu
          className="culmen-comments__menu"
          aria-label={t("comments.actions", { author })}
          items={actions}
        />
      )}
      <div className="culmen-comments__content">
        {isEditing ? (
          <div className="culmen-comments__edit">
            <CommentField
              id={id}
              drafts={edits}
              label={t("comments.editText")}
              submitLabel={t("comments.save")}
              mentions={mentions}
              submitShortcut={submitShortcut}
              onSend={(text, event) => onSave(id, text, event)}
              onEscape={(event) => {
                event.stopPropagation();
                onStopEditing();
              }}
            >
              <Button variant="ghost" size="sm" onClick={onStopEditing}>
                {t("comments.cancel")}
              </Button>
            </CommentField>
          </div>
        ) : (
          <Markdown className="culmen-comments__body" mention={drawMention}>
            {body}
          </Markdown>
        )}
        {isOpen && <Extra threadId={threadId} id={id} />}
        {((isOpen && canReact) || reactions.length > 0) && (
          <Reactions
            reactions={reactions}
            onReact={
              isOpen && canReact
                ? (change, details) => panel.react({ threadId, id, ...change }, details)
                : undefined
            }
          />
        )}
      </div>
    </li>
  );
}
