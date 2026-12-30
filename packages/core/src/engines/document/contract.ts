import type { TextEditorAdapter, TextRange } from "@ui-sdk/core/trigger-menu";
import type { ChangeDetails } from "../../change.ts";
import type { QuotedPassage } from "../../passages.ts";
import type { Actor } from "../runs/events.ts";
import type { SharedText, TextPlace } from "../together/index.ts";

export type DocumentTextStyle = "strong" | "emphasis" | "delete" | "codeSpan";
export type DocumentBlock =
  | "paragraph"
  | "heading1"
  | "heading2"
  | "heading3"
  | "heading4"
  | "heading5"
  | "heading6"
  | "code";
export type DocumentList = "bullet" | "ordered" | "task";

export type DocumentCommand =
  | { type: "style"; style: DocumentTextStyle }
  | { type: "block"; block: DocumentBlock }
  | { type: "list"; list: DocumentList }
  | { type: "quote" }
  | { type: "link"; href: string | null }
  | { type: "image"; src: string; alt: string }
  | { type: "table" }
  | { type: "rule" }
  | { type: "row" }
  | { type: "column" }
  | { type: "deleteRow" }
  | { type: "deleteColumn" }
  | { type: "deleteTable" }
  | { type: "undo" }
  | { type: "redo" };

export interface DocumentChange {
  id: string;
  before: string;
  after: string;
  by: Actor;
  label?: string;
}

export interface DocumentComment extends QuotedPassage {
  id: string;
  outdated?: boolean;
}

export type DocumentChangeReason =
  | "input-change"
  | "paste"
  | "cut"
  | "drop"
  | "format-press"
  | "keep-press"
  | "undo-press";

export interface DocumentImage {
  src: string;
  alt: string;
}

export interface DocumentPlace {
  anchor: TextPlace;
  head: TextPlace;
}

export interface DocumentSpan {
  anchor: number;
  head: number;
}

export interface DocumentPerson extends DocumentSpan {
  key: string;
  name: string;
  hue: string;
  spot: TextPlace;
}

export interface DocumentState {
  styles: Readonly<Record<DocumentTextStyle, boolean>>;
  block: DocumentBlock;
  list: DocumentList | null;
  isQuote: boolean;
  isTable: boolean;
  link: string | null;
  image: DocumentImage | null;
  canUndo: boolean;
  canRedo: boolean;
  isEmpty: boolean;
  canComment: boolean;
  placed: readonly string[];
}

export interface DocumentEditorOptions {
  field: HTMLElement;
  value: string;
  readOnly: boolean;
  shared: () => SharedText | undefined;
  taskLabel: (checked: boolean) => string;
  commentLabel: () => string;
  onChange: (value: string, details: ChangeDetails<DocumentChangeReason>, before: string) => void;
  onState: (state: DocumentState) => void;
  onChangePress: (id: string, event: MouseEvent) => void;
  resolveImage: (src: string) => string | null;
  onImages: (files: readonly File[]) => boolean;
  onImagePress: () => void;
  onLink: () => void;
  onLeave: () => boolean;
  onCommentKey: (event: Event | undefined) => boolean;
  onCommentPress: (id: string, event: MouseEvent) => void;
  onCommentsChange: (comments: readonly DocumentComment[]) => void;
}

export interface DocumentEditorHandle {
  value: () => string;
  setContent: (
    value: string,
    comments: readonly DocumentComment[],
    currentComment: string | null,
  ) => void;
  setPeople: (people: readonly DocumentPerson[]) => void;
  place: () => DocumentSpan | null;
  refresh: () => void;
  setReadOnly: (readOnly: boolean) => void;
  setChanges: (changes: readonly DocumentChange[], current: string | null) => void;
  run: (command: DocumentCommand, event?: Event) => boolean;
  runInstead: (range: TextRange, command: DocumentCommand | null, event?: Event) => void;
  can: (command: DocumentCommand) => boolean;
  editor: TextEditorAdapter;
  insert: (markdown: string, event?: Event) => boolean;
  keep: (
    ids: readonly string[],
    event: Event | undefined,
    accept: (applied: readonly string[], details: ChangeDetails<DocumentChangeReason>) => void,
  ) => boolean;
  showChange: (id: string) => void;
  passage: () => QuotedPassage | null;
  focus: () => void;
  destroy: () => void;
  restore: () => void;
}
