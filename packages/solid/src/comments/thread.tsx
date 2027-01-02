import { isComposingKey } from "@culmen/core/controls";
import { createSignal, createUniqueId, For, Show, type Accessor } from "solid-js";
import type { JSX } from "@solidjs/web";
import { fromText } from "@ui-sdk/solid/token-input";
import {
  commentsMessages,
  focusCommentField,
  isReplyWaiting,
  type ChangeDetails,
  type CommentThread,
  type PromptValue,
  type ReactionChange,
  type ReplyDraft,
  type ThreadComment,
} from "@culmen/core";
import type { MarkdownMention } from "@culmen/core/markdown";
import { agentIcon, checkIcon, deleteIcon, editIcon, undoIcon } from "@culmen/icons";
import { Avatar } from "../avatar/avatar.tsx";
import { Badge } from "../badge/badge.tsx";
import { Button } from "../button/button.tsx";
import { changeFrom } from "../change.ts";
import { Icon } from "../icon/icon.tsx";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Markdown } from "../markdown/markdown.tsx";
import { ActionMenu, type MenuAction } from "../menu/action-menu.tsx";
import type { PromptOptionSource } from "../prompt-editor/prompt-editor.tsx";
import { Reactions } from "../reactions/reactions.tsx";
import { TypingIndicator } from "../typing-indicator/typing-indicator.tsx";
import { CommentField } from "./comment-field.tsx";

export interface CommentAddress {
  threadId: string;
  id: string;
}

export interface CommentHandlers {
  onEdit?:
    | ((comment: CommentAddress & { body: string }, details: ChangeDetails<"edit-press">) => void)
    | undefined;
  onDelete?:
    | ((comment: CommentAddress, details: ChangeDetails<"remove-press">) => void)
    | undefined;
  onReact?: ((change: CommentAddress & ReactionChange, details: ChangeDetails) => void) | undefined;
  onResolve?: ((threadId: string, details: ChangeDetails<"resolve-press">) => void) | undefined;
  onReopen?: ((threadId: string, details: ChangeDetails<"reopen-press">) => void) | undefined;
}

export interface CommentLook {
  submitShortcut?: "enter" | "mod+enter" | undefined;
  mentions?: PromptOptionSource | undefined;
  mention?: ((mention: MarkdownMention) => JSX.Element) | undefined;
  children?:
    | ((comment: Accessor<ThreadComment>, thread: Accessor<CommentThread>) => JSX.Element)
    | undefined;
}

interface ThreadProps {
  thread: CommentThread;
  isOpen: boolean;
  canReply: boolean;
  draft: ReplyDraft;
  handlers: CommentHandlers;
  look: CommentLook;
  onToggle: (event: MouseEvent) => void;
  onClose: (event: KeyboardEvent) => void;
  onWrite: (value: PromptValue) => void;
  onSend: (text: string, event: Event | undefined) => void;
}

export function Thread(props: ThreadProps) {
  const { t } = useMessages(commentsMessages);
  const bodyId = createUniqueId();
  const [editing, setEditing] = createSignal<{ id: string; value: PromptValue } | null>(null);
  let root!: HTMLDivElement;

  const thread = () => props.thread;
  const first = () => thread().comments[0];
  const replies = () => thread().comments.length - 1;
  const about = () => thread().about ?? t("comments.everything");
  const settles = () => (thread().resolved ? props.handlers.onReopen : props.handlers.onResolve);
  const focusAbout = () =>
    root.querySelector<HTMLElement>(".culmen-comments__about")?.focus({ preventScroll: true });

  const settle = (event: Event) => {
    const { id, resolved } = thread();
    if (resolved) props.handlers.onReopen?.(id, changeFrom("reopen-press", event));
    else props.handlers.onResolve?.(id, changeFrom("resolve-press", event));
  };

  const saveEdit = (id: string, body: string, event: Event | undefined) => {
    const details = changeFrom("edit-press", event);
    props.handlers.onEdit?.({ threadId: thread().id, id, body }, details);
    if (details.canceled) return;
    setEditing(null);
    focusAbout();
  };

  const stopEditing = () => {
    setEditing(null);
    focusAbout();
  };

  const actionsOf = (comment: ThreadComment): MenuAction[] => {
    if (!comment.mine || comment.saving || thread().resolved) return [];
    return [
      ...(props.handlers.onEdit
        ? [
            {
              id: "edit",
              label: t("comments.edit"),
              icon: editIcon,
              onSelect: () => {
                setEditing({ id: comment.id, value: fromText(comment.body) });
                setTimeout(() => focusCommentField(root.querySelector(".culmen-comments__edit")));
              },
            },
          ]
        : []),
      ...(props.handlers.onDelete
        ? [
            {
              id: "delete",
              label: t("comments.delete"),
              icon: deleteIcon,
              onSelect: (event: Event) =>
                props.handlers.onDelete?.(
                  { threadId: thread().id, id: comment.id },
                  changeFrom("remove-press", event),
                ),
            },
          ]
        : []),
    ];
  };

  const view = (comment: Accessor<ThreadComment>) => (
    <li class="culmen-comments__comment" data-comment={comment().id}>
      <Avatar
        class="culmen-comments__avatar"
        name={comment().author}
        src={comment().avatar}
        size="sm"
        aria-hidden="true"
      />
      <div class="culmen-comments__meta">
        <span class="culmen-comments__author">{comment().author}</span>
        <Show when={comment().agent}>
          <span class="culmen-comments__agent">
            <Icon icon={agentIcon} size="sm" decorative />
            {t("comments.agent")}
          </span>
        </Show>
        <Show when={comment().time}>
          <span class="culmen-comments__time">{comment().time}</span>
        </Show>
        <Show when={comment().edited}>
          <span class="culmen-comments__edited">{t("comments.edited")}</span>
        </Show>
        <Show when={comment().saving}>
          <span class="culmen-comments__saving">{t("comments.saving")}</span>
        </Show>
      </div>
      <Show when={props.isOpen && actionsOf(comment()).length > 0}>
        <ActionMenu
          class="culmen-comments__menu"
          aria-label={t("comments.actions", { author: comment().author })}
          items={actionsOf(comment())}
        />
      </Show>
      <div class="culmen-comments__content">
        <Show
          when={editing()?.id === comment().id && editing()}
          fallback={
            <Markdown class="culmen-comments__body" mention={props.look.mention}>
              {comment().body}
            </Markdown>
          }
        >
          {(edit) => (
            <div class="culmen-comments__edit">
              <CommentField
                label={t("comments.editText")}
                submitLabel={t("comments.save")}
                value={edit().value}
                mentions={props.look.mentions}
                submitShortcut={props.look.submitShortcut}
                onWrite={(value) => setEditing({ id: comment().id, value })}
                onSend={(body, event) => saveEdit(comment().id, body, event)}
                onEscape={(event) => {
                  event.stopPropagation();
                  stopEditing();
                }}
              >
                <Button variant="ghost" size="sm" onClick={stopEditing}>
                  {t("comments.cancel")}
                </Button>
              </CommentField>
            </div>
          )}
        </Show>
        <Show when={props.isOpen && props.look.children}>
          {props.look.children?.(comment, thread)}
        </Show>
        <Show when={(props.isOpen && props.handlers.onReact) || comment().reactions?.length}>
          <Reactions
            reactions={comment().reactions ?? []}
            onReact={
              props.isOpen && props.handlers.onReact
                ? (change, details) =>
                    props.handlers.onReact?.(
                      { threadId: thread().id, id: comment().id, ...change },
                      details,
                    )
                : undefined
            }
          />
        </Show>
      </div>
    </li>
  );

  return (
    <div
      class="culmen-comments__thread"
      ref={root}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.defaultPrevented || !props.isOpen) return;
        if (isComposingKey(event)) return;
        props.onClose(event);
        focusAbout();
      }}
    >
      <div class="culmen-comments__header">
        <button
          class="culmen-comments__about"
          type="button"
          aria-expanded={props.isOpen ? "true" : "false"}
          aria-controls={bodyId}
          aria-label={t("comments.about", { about: about(), author: first()?.author ?? "" })}
          onClick={(event) => props.onToggle(event)}
        >
          {about()}
        </button>
        <Show when={thread().unread}>
          <Badge tone="accent">{t("comments.unread")}</Badge>
        </Show>
        <Show when={settles()}>
          <IconButton
            class="culmen-comments__settle"
            size="sm"
            icon={thread().resolved ? undoIcon : checkIcon}
            aria-label={t(thread().resolved ? "comments.reopenThread" : "comments.resolveThread", {
              author: first()?.author ?? "",
            })}
            onClick={settle}
          />
        </Show>
      </div>
      <Show when={thread().outdated}>
        <p class="culmen-comments__outdated">{t("comments.outdated")}</p>
      </Show>
      <ol class="culmen-comments__comments" id={bodyId}>
        <For
          each={props.isOpen ? thread().comments : thread().comments.slice(0, 1)}
          keyed={({ id }) => id}
        >
          {view}
        </For>
      </ol>
      <Show when={!props.isOpen && (replies() > 0 || thread().note)}>
        <p class="culmen-comments__more">
          <Show when={replies() > 0}>
            <span>{t("comments.replies", { count: replies() })}</span>
          </Show>
          <Show when={thread().note}>
            <Badge tone="accent">{thread().note}</Badge>
          </Show>
        </p>
      </Show>
      <Show when={thread().typing?.length}>
        <TypingIndicator names={thread().typing ?? []} />
      </Show>
      <Show when={props.isOpen && props.canReply && !thread().resolved}>
        <CommentField
          label={t("comments.reply")}
          placeholder={t(props.look.mentions ? "comments.replyHint" : "comments.reply")}
          submitLabel={t("comments.reply")}
          value={props.draft.value}
          mentions={props.look.mentions}
          submitShortcut={props.look.submitShortcut}
          isSaving={isReplyWaiting(props.draft)}
          hasFailed={props.draft.hasFailed}
          onWrite={props.onWrite}
          onSend={props.onSend}
        />
      </Show>
    </div>
  );
}
