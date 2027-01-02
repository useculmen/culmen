"use client";

import { documentEditorMessages } from "@culmen/core";
import type { DocumentSession } from "@culmen/core/engines/document-session";
import { commentIcon } from "@culmen/icons";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type FocusEvent,
  type SyntheticEvent,
} from "react";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Markdown } from "../markdown/markdown.tsx";
import { mergeRefs } from "../refs.ts";
import { createEditor, useLoaded, useSession } from "./editor.ts";
import { EditorToolbar } from "./editor-toolbar.tsx";
import type { InsertMenuProps } from "./insert-menu.tsx";
import { ReviewBar } from "./review-bar.tsx";
import type { DocumentEditorProps } from "./types.ts";

const loadInsertMenu = () => import("./insert-menu.tsx");
const loadImagePanel = () => import("./image-panel.tsx");
const loadLinkPanel = () => import("./link-panel.tsx");

interface PartProps {
  session: DocumentSession;
}

const keepFocus = (event: SyntheticEvent) => event.preventDefault();

function ReadingBar({ session }: PartProps) {
  const { t } = useMessages(documentEditorMessages);
  const canComment = useSession(session, ({ text }) => text?.canComment ?? false);
  return (
    <div className="culmen-document-editor__reading">
      <Button
        size="sm"
        variant="ghost"
        disabled={!canComment}
        onMouseDown={keepFocus}
        onClick={(event) => session.comment(event.nativeEvent)}
      >
        <Icon icon={commentIcon} size="sm" decorative />
        {t("documentEditor.comment")}
      </Button>
    </div>
  );
}

interface BarsProps extends PartProps {
  readOnly: boolean;
  canComment: boolean;
  canKeep: boolean;
  canUndo: boolean;
}

function Bars({ session, readOnly, canComment, canKeep, canUndo }: BarsProps) {
  const review = useSession(session, (state) => state.review);
  const isReady = useSession(session, ({ handle }) => handle !== undefined);
  const current = review?.change.id ?? null;
  useLayoutEffect(() => session.arrive(current), [session, current]);
  if (readOnly && !canComment && !review) return null;
  return (
    <div ref={(bars) => session.attachBars(bars)} className="culmen-document-editor__bars">
      {!readOnly && <EditorToolbar session={session} canComment={canComment} />}
      {readOnly && canComment && <ReadingBar session={session} />}
      {review && (
        <ReviewBar
          {...review}
          isReady={isReady}
          onStep={session.step}
          onKeep={canKeep ? session.keep : undefined}
          onUndo={canUndo ? session.undo : undefined}
        />
      )}
    </div>
  );
}

interface PageProps extends PartProps {
  label: string;
  placeholder: string | undefined;
  readOnly: boolean;
}

function Page({ session, label, placeholder, readOnly }: PageProps) {
  const field = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => session.mount(field.current!), [session]);
  return (
    <div
      ref={field}
      className="culmen-prose culmen-markdown culmen-document-editor__field"
      role="textbox"
      aria-multiline="true"
      aria-label={label}
      aria-placeholder={placeholder}
      aria-readonly={readOnly ? "true" : undefined}
      tabIndex={0}
    />
  );
}

function Inserting({ session, Menu }: PartProps & { Menu: ComponentType<InsertMenuProps> }) {
  const handle = useSession(session, (state) => state.handle);
  const isTable = useSession(session, ({ text }) => text?.isTable ?? false);
  return handle && <Menu handle={handle} isTable={isTable} onImage={session.openImage} />;
}

function Linking({ session }: PartProps) {
  const panel = useSession(session, (state) => state.link);
  const href = useSession(session, ({ text }) => text?.link ?? null);
  const loaded = useLoaded(loadLinkPanel, panel);
  return (
    loaded &&
    panel && (
      <loaded.LinkPanel
        anchor={panel.anchor}
        open={panel.isOpen}
        href={href}
        finalFocus={session.field}
        onApply={session.applyLink}
        onClose={session.closeLink}
      />
    )
  );
}

function Placing({
  session,
  onUpload,
}: PartProps & { onUpload: ((file: File) => Promise<string>) | undefined }) {
  const panel = useSession(session, (state) => state.image);
  const image = useSession(session, ({ text }) => text?.image ?? null);
  const loaded = useLoaded(loadImagePanel, panel);
  return (
    loaded &&
    panel && (
      <loaded.ImagePanel
        anchor={panel.anchor}
        open={panel.isOpen}
        image={panel.file ? null : image}
        file={panel.file}
        turn={panel.turn}
        finalFocus={session.field}
        onUpload={onUpload}
        onApply={session.applyImage}
        onClose={session.closeImage}
      />
    )
  );
}

export function DocumentEditor({
  "aria-label": label,
  value,
  defaultValue,
  shared,
  people,
  placeholder,
  readOnly = false,
  changes,
  resolveImage,
  uploadImage,
  onValueChange,
  onKeep,
  onUndo,
  comments,
  currentComment,
  onComment,
  onCommentPress,
  onCommentsChange,
  onFocus,
  ref,
  className,
  ...rest
}: DocumentEditorProps) {
  const { t } = useMessages(documentEditorMessages);
  const options = {
    value,
    defaultValue,
    shared,
    people,
    readOnly,
    changes,
    resolveImage,
    uploadImage,
    onValueChange,
    onKeep,
    onUndo,
    comments,
    currentComment,
    onComment,
    onCommentPress,
    onCommentsChange,
    t,
  };
  const [{ session, follow, upload }] = useState(() => createEditor(options));
  const isLoaded = useSession(session, (state) => state.isLoaded);
  const [insert, setInsert] = useState<{ InsertMenu: ComponentType<InsertMenuProps> }>();
  useLayoutEffect(() => follow(options));
  useEffect(() => session.load(), [session]);
  const enter = (event: FocusEvent<HTMLDivElement>) => {
    onFocus?.(event);
    if (!readOnly && !insert) loadInsertMenu().then(setInsert, () => {});
  };
  return (
    <div
      {...rest}
      ref={mergeRefs<HTMLDivElement>(ref, session.attach)}
      className={classes("culmen-document-editor", className)}
      onFocus={enter}
    >
      <Bars
        session={session}
        readOnly={readOnly}
        canComment={onComment !== undefined}
        canKeep={onKeep !== undefined}
        canUndo={onUndo !== undefined}
      />
      {isLoaded && (
        <Page session={session} label={label} placeholder={placeholder} readOnly={readOnly} />
      )}
      {!isLoaded && (
        <div className="culmen-document-editor__field" onPointerDown={session.focus}>
          <Markdown highlight={null}>{shared?.read() ?? value ?? defaultValue ?? ""}</Markdown>
        </div>
      )}
      {!readOnly && insert && <Inserting session={session} Menu={insert.InsertMenu} />}
      <Placing session={session} onUpload={uploadImage && upload} />
      <Linking session={session} />
    </div>
  );
}
