"use client";

import { documentEditorMessages } from "@culmen/core";
import type { DocumentState } from "@culmen/core/engines/document";
import {
  documentBlockName,
  documentLists,
  documentStyles,
  type DocumentSession,
} from "@culmen/core/engines/document-session";
import {
  boldIcon,
  chevronDownIcon,
  codeIcon,
  commentIcon,
  imageIcon,
  italicIcon,
  linkIcon,
  listIcon,
  listNumbersIcon,
  quoteIcon,
  redoIcon,
  removeIcon,
  strikethroughIcon,
  tableIcon,
  taskIcon,
  undoIcon,
  type IconSource,
} from "@culmen/icons";
import { useRef, type KeyboardEvent, type SyntheticEvent } from "react";
import { Icon } from "../icon/icon.tsx";
import { useLazyMenu } from "../lazy-menu.ts";
import { useMessages } from "../locale/locale.tsx";
import { Toolbar, type ToolbarButtonProps } from "../toolbar/index.ts";
import { useSession } from "./editor.ts";

const icons = {
  strong: boldIcon,
  emphasis: italicIcon,
  delete: strikethroughIcon,
  codeSpan: codeIcon,
  bullet: listIcon,
  ordered: listNumbersIcon,
  task: taskIcon,
} as const;

const loadMenus = () => import("./toolbar-menus.tsx");

interface PartProps {
  session: DocumentSession;
}

type When = (text: DocumentState | undefined) => boolean;

const isCode: When = (text) => text?.block === "code";
const isTable: When = (text) => text?.isTable ?? false;
const isLinked: When = (text) => (text?.link ?? null) !== null;
const isImage: When = (text) => (text?.image ?? null) !== null;
const isQuote: When = (text) => text?.isQuote ?? false;
const cannotComment: When = (text) => !text?.canComment;
const cannotUndo: When = (text) => !text?.canUndo;
const cannotRedo: When = (text) => !text?.canRedo;
const never: When = () => false;

interface ToolProps
  extends PartProps, Omit<ToolbarButtonProps, "children" | "aria-pressed" | "disabled"> {
  icon: IconSource;
  "aria-label": string;
  pressedWhen?: When;
  disabledWhen?: When;
}

function Tool({ session, icon, pressedWhen, disabledWhen = never, ...rest }: ToolProps) {
  const isPressed = useSession(session, ({ text }) => pressedWhen?.(text));
  const isDisabled = useSession(session, ({ text }) => disabledWhen(text));
  return (
    <Toolbar.Button
      {...rest}
      className="culmen-document-editor__tool"
      aria-pressed={isPressed}
      disabled={isDisabled}
    >
      <Icon icon={icon} size="sm" decorative />
    </Toolbar.Button>
  );
}

function BlockTool({ session }: PartProps) {
  const { t } = useMessages(documentEditorMessages);
  const button = useRef<HTMLButtonElement>(null);
  const { open, loaded, close, trigger } = useLazyMenu(button, loadMenus);
  const block = useSession(session, ({ text }) => text?.block ?? "paragraph");
  const isDisabled = useSession(session, ({ text }) => isTable(text));
  const kind = documentBlockName(block, t);
  const label = t("documentEditor.block", { kind });
  return (
    <>
      <Toolbar.Button
        {...trigger}
        ref={button}
        className="culmen-document-editor__block"
        aria-label={label}
        aria-haspopup="menu"
        disabled={isDisabled}
      >
        {kind}
        <Icon icon={chevronDownIcon} size="sm" decorative />
      </Toolbar.Button>
      {loaded && (
        <loaded.BlockMenu
          session={session}
          anchor={loaded.anchor}
          focus={open}
          onClose={close}
          label={label}
          block={block}
        />
      )}
    </>
  );
}

function TableMenuTool({ session }: PartProps) {
  const { t } = useMessages(documentEditorMessages);
  const button = useRef<HTMLButtonElement>(null);
  const { open, loaded, close, trigger } = useLazyMenu(button, loadMenus);
  const label = t("documentEditor.table");
  return (
    <>
      <Toolbar.Button
        {...trigger}
        ref={button}
        className="culmen-document-editor__block"
        aria-label={label}
        aria-haspopup="menu"
        aria-pressed="true"
      >
        <Icon icon={tableIcon} size="sm" decorative />
        <Icon icon={chevronDownIcon} size="sm" decorative />
      </Toolbar.Button>
      {loaded && (
        <loaded.TableMenu
          session={session}
          anchor={loaded.anchor}
          focus={open}
          onClose={close}
          label={label}
        />
      )}
    </>
  );
}

function TableTool({ session }: PartProps) {
  const { t } = useMessages(documentEditorMessages);
  const isInside = useSession(session, ({ text }) => isTable(text));
  if (isInside) return <TableMenuTool session={session} />;
  return (
    <Tool
      session={session}
      icon={tableIcon}
      aria-label={t("documentEditor.insertTable")}
      onClick={(event) => session.run({ type: "table" }, event.nativeEvent)}
    />
  );
}

const isInside = ({ currentTarget, target }: SyntheticEvent) =>
  currentTarget.contains(target as Node);

const keepFocus = (event: SyntheticEvent) => {
  if (isInside(event)) event.preventDefault();
};

export function EditorToolbar({ session, canComment }: PartProps & { canComment: boolean }) {
  const { t } = useMessages(documentEditorMessages);
  const { attachLink } = session;
  const leave = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || event.defaultPrevented || !isInside(event)) return;
    event.preventDefault();
    session.focusField();
  };
  return (
    <Toolbar.Root
      className="culmen-document-editor__toolbar"
      aria-label={t("documentEditor.toolbar")}
      onMouseDown={keepFocus}
      onKeyDown={leave}
    >
      <BlockTool session={session} />
      <Toolbar.Separator />
      {documentStyles.map(({ style, keys }) => (
        <Tool
          key={style}
          session={session}
          icon={icons[style]}
          aria-label={t(`documentEditor.${style}`)}
          aria-keyshortcuts={keys}
          pressedWhen={(text) => text?.styles[style] ?? false}
          disabledWhen={isCode}
          onClick={(event) => session.run({ type: "style", style }, event.nativeEvent)}
        />
      ))}
      <Tool
        ref={attachLink}
        session={session}
        icon={linkIcon}
        aria-label={t("documentEditor.link")}
        aria-keyshortcuts="Control+K Meta+K"
        aria-haspopup="dialog"
        pressedWhen={isLinked}
        disabledWhen={isCode}
        onClick={session.openLink}
      />
      {canComment && (
        <Tool
          session={session}
          icon={commentIcon}
          aria-label={t("documentEditor.comment")}
          aria-keyshortcuts="Control+Alt+M Meta+Alt+M"
          disabledWhen={cannotComment}
          onClick={(event) => session.comment(event.nativeEvent)}
        />
      )}
      <Toolbar.Separator />
      {documentLists.map(({ list, keys }) => (
        <Tool
          key={list}
          session={session}
          icon={icons[list]}
          aria-label={t(`documentEditor.${list}`)}
          aria-keyshortcuts={keys}
          pressedWhen={(text) => text?.list === list}
          disabledWhen={isTable}
          onClick={(event) => session.run({ type: "list", list }, event.nativeEvent)}
        />
      ))}
      <Tool
        session={session}
        icon={quoteIcon}
        aria-label={t("documentEditor.quote")}
        pressedWhen={isQuote}
        disabledWhen={isTable}
        onClick={(event) => session.run({ type: "quote" }, event.nativeEvent)}
      />
      <Toolbar.Separator />
      <TableTool session={session} />
      <Tool
        session={session}
        icon={imageIcon}
        aria-label={t("documentEditor.image")}
        aria-haspopup="dialog"
        pressedWhen={isImage}
        disabledWhen={isCode}
        onClick={session.openImage}
      />
      <Tool
        session={session}
        icon={removeIcon}
        aria-label={t("documentEditor.rule")}
        disabledWhen={isTable}
        onClick={(event) => session.run({ type: "rule" }, event.nativeEvent)}
      />
      <Toolbar.Separator />
      <Tool
        session={session}
        icon={undoIcon}
        aria-label={t("documentEditor.undo")}
        aria-keyshortcuts="Control+Z Meta+Z"
        disabledWhen={cannotUndo}
        onClick={(event) => session.run({ type: "undo" }, event.nativeEvent)}
      />
      <Tool
        session={session}
        icon={redoIcon}
        aria-label={t("documentEditor.redo")}
        aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z"
        disabledWhen={cannotRedo}
        onClick={(event) => session.run({ type: "redo" }, event.nativeEvent)}
      />
    </Toolbar.Root>
  );
}
