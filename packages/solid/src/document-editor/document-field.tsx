import { createEffect, onSettled } from "solid-js";
import { documentEditorMessages, type ChangeDetails } from "@culmen/core";
import type {
  createDocumentEditor,
  DocumentChange,
  DocumentChangeReason,
  DocumentComment,
  DocumentEditorHandle,
  DocumentState,
} from "@culmen/core/engines/document";
import { useMessages } from "../locale/locale.tsx";

export interface DocumentFieldProps {
  create: typeof createDocumentEditor;
  label: string;
  placeholder: string | undefined;
  value: string;
  readOnly: boolean;
  changes: readonly DocumentChange[];
  current: string | null;
  onReady: (handle: DocumentEditorHandle | undefined) => void;
  onChange: (value: string, details: ChangeDetails<DocumentChangeReason>) => void;
  onState: (state: DocumentState) => void;
  onChangePress: (id: string) => void;
  resolveImage: (src: string) => string | null;
  onImages: (files: readonly File[]) => boolean;
  onImage: () => void;
  onLink: () => void;
  onLeave: () => boolean;
  comments: readonly DocumentComment[];
  currentComment: string | null;
  onComment: (event: Event | undefined) => boolean;
  onCommentPress: (id: string, event: Event) => void;
  onCommentsChange: (comments: readonly DocumentComment[]) => void;
}

export function DocumentField(props: DocumentFieldProps) {
  const { t } = useMessages(documentEditorMessages);
  let field!: HTMLDivElement;
  let handle: DocumentEditorHandle | undefined;

  onSettled(() => {
    const made = props.create({
      field,
      value: props.value,
      readOnly: props.readOnly,
      taskLabel: (checked) => t(checked ? "documentEditor.done" : "documentEditor.toDo"),
      commentLabel: () => t("documentEditor.commented"),
      onChange: (value, details) => props.onChange(value, details),
      onState: (state) => props.onState(state),
      onChangePress: (id) => props.onChangePress(id),
      resolveImage: (src) => props.resolveImage(src),
      onImages: (files) => props.onImages(files),
      onImagePress: () => props.onImage(),
      onLink: () => props.onLink(),
      onLeave: () => props.onLeave(),
      onCommentKey: (event) => props.onComment(event),
      onCommentPress: (id, event) => props.onCommentPress(id, event),
      onCommentsChange: (comments) => props.onCommentsChange(comments),
    });
    made.setChanges(props.changes, props.current);
    made.setContent(props.value, props.comments, props.currentComment);
    handle = made;
    props.onReady(made);
    return () => {
      handle = undefined;
      props.onReady(undefined);
      made.destroy();
    };
  });
  createEffect(
    () => ({ value: props.value, comments: props.comments, comment: props.currentComment }),
    ({ value, comments, comment }) => handle?.setContent(value, comments, comment),
  );
  createEffect(
    () => props.readOnly,
    (readOnly) => handle?.setReadOnly(readOnly),
  );
  createEffect(
    () => ({ changes: props.changes, current: props.current }),
    ({ changes, current }) => handle?.setChanges(changes, current),
  );

  return (
    <div
      ref={field}
      class="culmen-prose culmen-markdown culmen-document-editor__field"
      role="textbox"
      aria-multiline="true"
      aria-label={props.label}
      aria-placeholder={props.placeholder}
      aria-readonly={props.readOnly ? "true" : undefined}
      tabindex="0"
    />
  );
}
