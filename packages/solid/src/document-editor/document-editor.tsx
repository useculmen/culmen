import { createEffect, createMemo, createSignal, omit, onSettled, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  documentEditorMessages,
  keepEqual,
  type ChangeDetails,
  type QuotedPassage,
} from "@culmen/core";
import type {
  DocumentChange,
  DocumentChangeReason,
  DocumentCommand,
  DocumentComment,
  DocumentEditorHandle,
  DocumentState,
} from "@culmen/core/engines/document";
import { commentIcon } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { changeFrom } from "../change.ts";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Markdown } from "../markdown/markdown.tsx";
import { DocumentField } from "./document-field.tsx";
import { EditorToolbar } from "./editor-toolbar.tsx";
import type { ImagePanel } from "./image-panel.tsx";
import type { InsertMenu } from "./insert-menu.tsx";
import type { LinkPanel } from "./link-panel.tsx";
import { ReviewBar } from "./review-bar.tsx";

export type { DocumentChange, DocumentChangeReason, DocumentComment };

export interface DocumentEditorProps extends Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "children" | "aria-label"
> {
  "aria-label": string;
  value?: string;
  defaultValue?: string;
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

type Engine = typeof import("@culmen/core/engines/document");

const noChanges: readonly DocumentChange[] = [];
const noComments: readonly DocumentComment[] = [];

export function DocumentEditor(props: DocumentEditorProps) {
  const rest = omit(
    props,
    "aria-label",
    "value",
    "defaultValue",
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
  const [engine, setEngine] = createSignal<Engine>();
  const [handle, setHandle] = createSignal<DocumentEditorHandle>();
  const [state, setState] = createSignal<DocumentState>();
  const [typed, setTyped] = createSignal<string>();
  const [chosen, setChosen] = createSignal<string>();
  const [link, setLink] = createSignal<typeof LinkPanel>();
  const [linking, setLinking] = createSignal<HTMLElement>();
  const [imagePanel, setImagePanel] = createSignal<typeof ImagePanel>();
  const [placing, setPlacing] = createSignal<HTMLElement>();
  const [files, setFiles] = createSignal<readonly File[]>([]);
  const [insertMenu, setInsertMenu] = createSignal<typeof InsertMenu>();
  const waiting: ((ready: DocumentEditorHandle) => void)[] = [];
  let root!: HTMLDivElement;
  let linkButton!: HTMLButtonElement;
  let isLoading = false;
  let isFollowing = false;

  const field = () => root.querySelector<HTMLElement>(".culmen-document-editor__field");
  const value = () => props.value ?? typed() ?? props.defaultValue ?? "";

  const load = () => {
    if (isLoading) return;
    isLoading = true;
    import("@culmen/core/engines/document").then(
      (loaded) => setEngine(() => loaded),
      () => {
        isLoading = false;
      },
    );
  };
  onSettled(load);
  const whenReady = (run: (ready: DocumentEditorHandle) => void) => {
    const ready = handle();
    if (ready) return run(ready);
    waiting.push(run);
    load();
  };

  const given = createMemo<readonly DocumentChange[]>((last) =>
    keepEqual(last, props.changes ?? noChanges),
  );
  const comments = createMemo<readonly DocumentComment[]>((last) =>
    keepEqual(last, props.comments ?? noComments),
  );
  const isPlaced = (id: string) => state()?.placed.includes(id) ?? false;
  const changes = createMemo(() => {
    const placed = state()?.placed ?? [];
    const place = ({ id }: DocumentChange) => {
      const at = placed.indexOf(id);
      return at === -1 ? placed.length : at;
    };
    return given().toSorted((a, b) => place(a) - place(b));
  });
  const current = createMemo<{ change: DocumentChange; index: number } | undefined>((last) => {
    const list = changes();
    const found = [chosen(), last?.change.id]
      .map((id) => list.findIndex((change) => change.id === id))
      .find((index) => index !== -1);
    const index = found ?? Math.min(last?.index ?? 0, list.length - 1);
    const change = list[index];
    return change && { change, index };
  });
  const currentId = createMemo(() => current()?.change.id ?? null);

  const run = (command: DocumentCommand, event: Event | undefined) =>
    whenReady((ready) => {
      ready.run(command, event);
      if (root.contains(document.activeElement)) return;
      ready.focus();
    });
  const comment = (event: Event | undefined) => {
    const passage = handle()?.passage();
    if (!props.onComment || !passage) return false;
    props.onComment(passage, changeFrom("press", event));
    return true;
  };
  const loadInsertMenu = () => {
    if (props.readOnly || insertMenu()) return;
    void import("./insert-menu.tsx").then(({ InsertMenu: Menu }) => setInsertMenu(() => Menu));
  };
  const caretPart = () => {
    const { anchorNode } = getSelection() ?? {};
    const text = anchorNode?.parentElement?.closest<HTMLElement>(
      "p, h1, h2, h3, h4, h5, h6, td, th",
    );
    return text && field()?.contains(text) ? text : linkButton;
  };
  const openImage = (added: readonly File[] = []) => {
    setFiles(added);
    setPlacing(caretPart());
    void import("./image-panel.tsx").then(({ ImagePanel: Panel }) => setImagePanel(() => Panel));
  };
  const openLink = () => {
    setLinking(caretPart());
    void import("./link-panel.tsx").then(({ LinkPanel: Panel }) => setLink(() => Panel));
  };

  const step = (by: -1 | 1) => {
    const list = changes();
    const next = list[((current()?.index ?? 0) + by + list.length) % list.length];
    isFollowing = true;
    setChosen(next?.id);
  };
  const decided = (all: boolean) =>
    all ? changes().map(({ id }) => id) : [currentId()].filter((id) => id !== null);
  const keep = (all: boolean, event: Event) => {
    const ids = decided(all).filter(isPlaced);
    isFollowing = true;
    const { onKeep } = props;
    handle()?.keep(ids, event, (applied, details) => onKeep?.(applied, details));
  };
  const undo = (all: boolean, event: Event) => {
    isFollowing = true;
    props.onUndo?.(decided(all), changeFrom("press", event));
  };

  createEffect(currentId, (id) => {
    if (!isFollowing) return;
    isFollowing = false;
    if (id !== null) handle()?.showChange(id);
    else if (document.activeElement === document.body) field()?.focus();
  });

  return (
    <div
      {...rest}
      ref={root}
      class={["culmen-document-editor", props.class]}
      onFocusIn={loadInsertMenu}
    >
      <Show when={!props.readOnly || current() || props.onComment}>
        <div class="culmen-document-editor__bars">
          <Show when={!props.readOnly}>
            <EditorToolbar
              state={state()}
              onRun={run}
              onLink={openLink}
              onComment={props.onComment && comment}
              onImage={() => openImage()}
              onEscape={() => field()?.focus()}
              linkRef={(button) => {
                linkButton = button;
              }}
              finalFocus={field}
            />
          </Show>
          <Show when={props.readOnly && props.onComment}>
            <div class="culmen-document-editor__reading">
              <Button
                size="sm"
                variant="ghost"
                disabled={!state()?.canComment}
                onMouseDown={(event) => event.preventDefault()}
                onClick={comment}
              >
                <Icon icon={commentIcon} size="sm" decorative />
                {t("documentEditor.comment")}
              </Button>
            </div>
          </Show>
          <Show when={current()}>
            {(shown) => (
              <ReviewBar
                change={shown().change}
                index={shown().index}
                total={changes().length}
                isPlaced={isPlaced(shown().change.id)}
                isReady={handle() !== undefined}
                hasPlaced={changes().some(({ id }) => isPlaced(id))}
                onStep={step}
                onKeep={props.onKeep && keep}
                onUndo={props.onUndo && undo}
              />
            )}
          </Show>
        </div>
      </Show>
      <Show
        when={engine()}
        keyed
        fallback={
          <div
            class="culmen-document-editor__field"
            onPointerDown={() => whenReady((ready) => ready.focus())}
          >
            <Markdown highlight={null}>{value()}</Markdown>
          </div>
        }
      >
        {({ createDocumentEditor }) => (
          <DocumentField
            create={createDocumentEditor}
            label={props["aria-label"]}
            placeholder={props.placeholder}
            value={value()}
            readOnly={props.readOnly ?? false}
            changes={given()}
            current={currentId()}
            onReady={(ready) => {
              setHandle(ready);
              if (ready) for (const start of waiting.splice(0)) start(ready);
            }}
            onChange={(next, details) => {
              props.onValueChange?.(next, details);
              if (!details.canceled) setTyped(next);
            }}
            onState={setState}
            onChangePress={setChosen}
            resolveImage={(src) => props.resolveImage?.(src) ?? null}
            onImages={(added) => {
              if (!props.uploadImage || props.readOnly) return false;
              openImage(added);
              return true;
            }}
            onImage={() => openImage()}
            onLink={openLink}
            comments={comments()}
            currentComment={props.currentComment ?? null}
            onComment={comment}
            onCommentPress={(id, event) => props.onCommentPress?.(id, changeFrom("press", event))}
            onCommentsChange={(next) => props.onCommentsChange?.(next)}
            onLeave={() => {
              const first = root.querySelector<HTMLElement>(
                '.culmen-document-editor__toolbar [tabindex="0"]',
              );
              first?.focus();
              return first !== null;
            }}
          />
        )}
      </Show>
      <Show when={!props.readOnly && insertMenu()} keyed>
        {(Menu) => (
          <Show when={handle()} keyed>
            {(ready) => (
              <Menu
                handle={ready}
                isTable={state()?.isTable ?? false}
                onImage={() => openImage()}
              />
            )}
          </Show>
        )}
      </Show>
      <Show when={imagePanel()} keyed>
        {(Panel) => (
          <Panel
            anchor={placing() ?? linkButton}
            open={placing() !== undefined}
            image={files().length > 0 ? null : (state()?.image ?? null)}
            file={files()[0]}
            finalFocus={field}
            onUpload={props.uploadImage}
            onApply={(image, event) => {
              if (!handle()?.run({ type: "image", ...image }, event)) return false;
              setFiles((left) => left.slice(1));
              if (files().length <= 1) setPlacing(undefined);
              return true;
            }}
            onClose={() => setPlacing(undefined)}
          />
        )}
      </Show>
      <Show when={link()} keyed>
        {(Panel) => (
          <Panel
            anchor={linking() ?? linkButton}
            open={linking() !== undefined}
            href={state()?.link ?? null}
            finalFocus={field}
            onApply={(href, event) => handle()?.run({ type: "link", href }, event) ?? false}
            onClose={() => setLinking(undefined)}
          />
        )}
      </Show>
    </div>
  );
}
