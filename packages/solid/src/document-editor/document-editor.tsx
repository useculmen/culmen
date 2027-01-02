import { createEffect, createMemo, createSignal, omit, onSettled, Show, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import { documentEditorMessages, type ChangeDetails, type QuotedPassage } from "@culmen/core";
import type {
  DocumentChange,
  DocumentChangeReason,
  DocumentComment,
  DocumentPlace,
} from "@culmen/core/engines/document";
import type { SharedPeople, SharedText } from "@culmen/core/engines/together";
import { createDocumentSession } from "@culmen/core/engines/document-session";
import { commentIcon } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { Icon } from "../icon/icon.tsx";
import { callHandler } from "../change.ts";
import { useMessages } from "../locale/locale.tsx";
import { Markdown } from "../markdown/markdown.tsx";
import { createStoreSignal } from "../store-signal/store-signal.ts";
import { DocumentField } from "./document-field.tsx";
import { EditorToolbar } from "./editor-toolbar.tsx";
import type { ImagePanel } from "./image-panel.tsx";
import type { InsertMenu } from "./insert-menu.tsx";
import type { LinkPanel } from "./link-panel.tsx";
import { ReviewBar } from "./review-bar.tsx";

export type { DocumentChange, DocumentChangeReason, DocumentComment, DocumentPlace };

export interface DocumentEditorProps extends Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "children" | "aria-label"
> {
  "aria-label": string;
  value?: string;
  defaultValue?: string;
  shared?: SharedText;
  people?: SharedPeople<DocumentPlace>;
  placeholder?: string;
  readOnly?: boolean;
  changes?: readonly DocumentChange[];
  resolveImage?: (src: string) => string | null;
  uploadImage?: (file: File) => Promise<string>;
  onValueChange?: (value: string, details: ChangeDetails<DocumentChangeReason>) => void;
  onKeep?: (ids: readonly string[], details: ChangeDetails) => void;
  onUndo?: (ids: readonly string[], details: ChangeDetails) => void;
  comments?: readonly DocumentComment[];
  currentComment?: string | null;
  onComment?: (passage: QuotedPassage, details: ChangeDetails) => void;
  onCommentPress?: (id: string, details: ChangeDetails) => void;
  onCommentsChange?: (comments: readonly DocumentComment[]) => void;
}

export function DocumentEditor(props: DocumentEditorProps) {
  const rest = omit(
    props,
    "aria-label",
    "value",
    "defaultValue",
    "shared",
    "people",
    "placeholder",
    "readOnly",
    "changes",
    "resolveImage",
    "uploadImage",
    "onValueChange",
    "onKeep",
    "onUndo",
    "comments",
    "currentComment",
    "onComment",
    "onCommentPress",
    "onCommentsChange",
    "class",
  );
  const { t } = useMessages(documentEditorMessages);
  const session = untrack(() => createDocumentSession({ options: () => props, t }));
  const shown = createStoreSignal(session.subscribe, session.read);
  const text = createMemo(() => shown().text);
  const review = createMemo(() => shown().review);
  const currentId = createMemo(() => review()?.change.id ?? null);
  const link = createMemo(() => shown().link);
  const image = createMemo(() => shown().image);
  const [linkPanel, setLinkPanel] = createSignal<typeof LinkPanel>();
  const [imagePanel, setImagePanel] = createSignal<typeof ImagePanel>();
  const [insertMenu, setInsertMenu] = createSignal<typeof InsertMenu>();

  onSettled(session.load);
  createEffect(
    () => ({
      value: props.value,
      defaultValue: props.defaultValue,
      shared: props.shared,
      people: props.people,
      readOnly: props.readOnly,
      changes: props.changes?.map((change) => ({ ...change })),
      comments: props.comments?.map((comment) => ({ ...comment })),
      currentComment: props.currentComment,
    }),
    session.follow,
  );
  createEffect(currentId, session.arrive);
  createEffect(link, (panel) => {
    if (panel)
      void import("./link-panel.tsx").then(({ LinkPanel: Panel }) => setLinkPanel(() => Panel));
  });
  createEffect(image, (panel) => {
    if (panel)
      void import("./image-panel.tsx").then(({ ImagePanel: Panel }) => setImagePanel(() => Panel));
  });
  const loadInsertMenu = () => {
    if (props.readOnly || insertMenu()) return;
    void import("./insert-menu.tsx").then(({ InsertMenu: Menu }) => setInsertMenu(() => Menu));
  };

  return (
    <div
      {...rest}
      ref={session.attach}
      class={["culmen-document-editor", props.class]}
      onFocusIn={(event) => {
        loadInsertMenu();
        callHandler(props.onFocusIn, event);
      }}
    >
      <Show when={!props.readOnly || review() || props.onComment}>
        <div ref={session.attachBars} class="culmen-document-editor__bars">
          <Show when={!props.readOnly}>
            <EditorToolbar
              state={text()}
              onRun={session.run}
              onLink={session.openLink}
              onComment={props.onComment && session.comment}
              onImage={session.openImage}
              onEscape={session.focusField}
              linkRef={session.attachLink}
              onMenuRun={session.runFromMenu}
              menuFocus={session.menuFocus}
            />
          </Show>
          <Show when={props.readOnly && props.onComment}>
            <div class="culmen-document-editor__reading">
              <Button
                size="sm"
                variant="ghost"
                disabled={!text()?.canComment}
                onMouseDown={(event) => event.preventDefault()}
                onClick={session.comment}
              >
                <Icon icon={commentIcon} size="sm" decorative />
                {t("documentEditor.comment")}
              </Button>
            </div>
          </Show>
          <Show when={review()}>
            {(current) => (
              <ReviewBar
                {...current()}
                isReady={shown().handle !== undefined}
                onStep={session.step}
                onKeep={props.onKeep && session.keep}
                onUndo={props.onUndo && session.undo}
              />
            )}
          </Show>
        </div>
      </Show>
      <Show
        when={shown().isLoaded}
        fallback={
          <div class="culmen-document-editor__field" onPointerDown={session.focus}>
            <Markdown highlight={null}>
              {props.shared?.read() ?? props.value ?? props.defaultValue ?? ""}
            </Markdown>
          </div>
        }
      >
        <DocumentField
          session={session}
          label={props["aria-label"]}
          placeholder={props.placeholder}
          readOnly={props.readOnly ?? false}
        />
      </Show>
      <Show when={!props.readOnly && insertMenu()} keyed>
        {(Menu) => (
          <Show when={shown().handle} keyed>
            {(handle) => (
              <Menu
                handle={handle}
                isTable={text()?.isTable ?? false}
                onImage={session.openImage}
              />
            )}
          </Show>
        )}
      </Show>
      <Show when={imagePanel()} keyed>
        {(Panel) => (
          <Show when={image()}>
            {(panel) => (
              <Panel
                anchor={panel().anchor}
                open={panel().isOpen}
                image={panel().file ? null : (text()?.image ?? null)}
                file={panel().file}
                finalFocus={session.field}
                onUpload={props.uploadImage}
                onApply={session.applyImage}
                onClose={session.closeImage}
              />
            )}
          </Show>
        )}
      </Show>
      <Show when={linkPanel()} keyed>
        {(Panel) => (
          <Show when={link()}>
            {(panel) => (
              <Panel
                anchor={panel().anchor}
                open={panel().isOpen}
                href={text()?.link ?? null}
                finalFocus={session.field}
                onApply={session.applyLink}
                onClose={session.closeLink}
              />
            )}
          </Show>
        )}
      </Show>
    </div>
  );
}
