import type {
  ChangeDetails,
  CommentPlaces,
  CommentThread,
  NewCommentThread,
  ReactionChange,
  ThreadComment,
} from "@culmen/core";
import type { PromptOptionSource } from "@culmen/core/engines/prompt";
import type { MarkdownMention } from "@culmen/core/markdown";
import type { ComponentPropsWithRef, ReactNode } from "react";

export type CommentsView = "open" | "resolved";

export type CommentsCurrentReason = "item-press" | "escape-key" | "add-press";

export interface CommentAddress {
  threadId: string;
  id: string;
}

export interface CommentsProps extends Omit<ComponentPropsWithRef<"section">, "children"> {
  threads: readonly CommentThread[];
  places?: CommentPlaces | undefined;
  newThread?: NewCommentThread | null | undefined;
  current?: string | null | undefined;
  defaultCurrent?: string | null | undefined;
  onCurrentChange?:
    | ((current: string | null, details: ChangeDetails<CommentsCurrentReason>) => void)
    | undefined;
  view?: CommentsView | undefined;
  defaultView?: CommentsView | undefined;
  onViewChange?: ((view: CommentsView, details: ChangeDetails) => void) | undefined;
  onAdd?:
    | ((
        comment: { threadId: string; body: string },
        details: ChangeDetails<"add-press">,
      ) => void | Promise<void>)
    | undefined;
  onDiscard?:
    | ((threadId: string, details: ChangeDetails<"remove-press" | "escape-key">) => void)
    | undefined;
  onEdit?:
    | ((comment: CommentAddress & { body: string }, details: ChangeDetails<"edit-press">) => void)
    | undefined;
  onDelete?:
    | ((comment: CommentAddress, details: ChangeDetails<"remove-press">) => void)
    | undefined;
  onReact?: ((change: CommentAddress & ReactionChange, details: ChangeDetails) => void) | undefined;
  onResolve?: ((threadId: string, details: ChangeDetails<"resolve-press">) => void) | undefined;
  onReopen?: ((threadId: string, details: ChangeDetails<"reopen-press">) => void) | undefined;
  mentions?: PromptOptionSource | undefined;
  submitShortcut?: "enter" | "mod+enter" | undefined;
  mention?: ((mention: MarkdownMention) => ReactNode) | undefined;
  children?: ((comment: ThreadComment, thread: CommentThread) => ReactNode) | undefined;
}
