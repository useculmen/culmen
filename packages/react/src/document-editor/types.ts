import type { ChangeDetails, QuotedPassage } from "@culmen/core";
import type {
  DocumentChange,
  DocumentChangeReason,
  DocumentComment,
  DocumentPlace,
} from "@culmen/core/engines/document";
import type { SharedPeople, SharedText } from "@culmen/core/engines/together";
import type { ComponentPropsWithRef } from "react";

export type { DocumentChange, DocumentChangeReason, DocumentComment, DocumentPlace };

export interface DocumentEditorProps extends Omit<
  ComponentPropsWithRef<"div">,
  "children" | "aria-label" | "defaultValue"
> {
  "aria-label": string;
  value?: string | undefined;
  defaultValue?: string | undefined;
  shared?: SharedText | undefined;
  people?: SharedPeople<DocumentPlace> | undefined;
  placeholder?: string | undefined;
  readOnly?: boolean | undefined;
  changes?: readonly DocumentChange[] | undefined;
  resolveImage?: ((src: string) => string | null) | undefined;
  uploadImage?: ((file: File) => Promise<string>) | undefined;
  onValueChange?:
    | ((value: string, details: ChangeDetails<DocumentChangeReason>) => void)
    | undefined;
  onKeep?: ((ids: readonly string[], details: ChangeDetails) => void) | undefined;
  onUndo?: ((ids: readonly string[], details: ChangeDetails) => void) | undefined;
  comments?: readonly DocumentComment[] | undefined;
  currentComment?: string | null | undefined;
  onComment?: ((passage: QuotedPassage, details: ChangeDetails) => void) | undefined;
  onCommentPress?: ((id: string, details: ChangeDetails) => void) | undefined;
  onCommentsChange?: ((comments: readonly DocumentComment[]) => void) | undefined;
}
