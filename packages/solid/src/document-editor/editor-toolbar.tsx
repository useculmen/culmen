import { For, omit, Show } from "solid-js";
import { documentEditorMessages } from "@culmen/core";
import type { DocumentCommand, DocumentState } from "@culmen/core/engines/document";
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
import { Icon } from "../icon/icon.tsx";
import { createLazyMenu } from "../lazy-menu.ts";
import { useMessages } from "../locale/locale.tsx";
import { Toolbar, type ToolbarButtonProps } from "../toolbar/toolbar.tsx";
import { blockName } from "./block-name.ts";

const styles = [
  { style: "strong", icon: boldIcon, keys: "Control+B Meta+B" },
  { style: "emphasis", icon: italicIcon, keys: "Control+I Meta+I" },
  { style: "delete", icon: strikethroughIcon, keys: "Control+Shift+X Meta+Shift+X" },
  { style: "codeSpan", icon: codeIcon, keys: "Control+E Meta+E" },
] as const;

const lists = [
  { list: "bullet", icon: listIcon, keys: "Control+Shift+8 Meta+Shift+8" },
  { list: "ordered", icon: listNumbersIcon, keys: "Control+Shift+7 Meta+Shift+7" },
  { list: "task", icon: taskIcon, keys: "Control+Shift+9 Meta+Shift+9" },
] as const;

export interface EditorToolbarProps {
  state: DocumentState | undefined;
  onRun: (command: DocumentCommand, event: Event | undefined) => void;
  onLink: () => void;
  onComment: ((event: Event) => void) | undefined;
  onImage: () => void;
  onEscape: () => void;
  linkRef: (button: HTMLButtonElement) => void;
  finalFocus: () => HTMLElement | null;
}

function ToolButton(
  props: Omit<ToolbarButtonProps, "children"> & { icon: IconSource; "aria-label": string },
) {
  const rest = omit(props, "icon");
  return (
    <Toolbar.Button {...rest} class="culmen-document-editor__tool">
      <Icon icon={props.icon} size="sm" decorative />
    </Toolbar.Button>
  );
}

const loadMenus = () => import("./toolbar-menus.tsx");

const pressed = (isOn: boolean | undefined) => (isOn ? "true" : "false");

export function EditorToolbar(props: EditorToolbarProps) {
  const { t } = useMessages(documentEditorMessages);
  const blockMenu = createLazyMenu(loadMenus);
  const tableMenu = createLazyMenu(loadMenus);
  let blockButton!: HTMLButtonElement;
  let tableButton!: HTMLButtonElement;
  let hasRun = false;

  const block = () => props.state?.block ?? "paragraph";
  const isCode = () => block() === "code";
  const isTable = () => props.state?.isTable ?? false;
  const blockLabel = () => t("documentEditor.block", { kind: blockName(block(), t) });
  const runFromMenu = (command: DocumentCommand, event: Event | undefined) => {
    hasRun = true;
    props.onRun(command, event);
  };
  const menuFocus = () => {
    const target = hasRun ? props.finalFocus() : null;
    hasRun = false;
    return target;
  };

  return (
    <Toolbar.Root
      class="culmen-document-editor__toolbar"
      aria-label={t("documentEditor.toolbar")}
      onMouseDown={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.defaultPrevented) return;
        event.preventDefault();
        props.onEscape();
      }}
    >
      <Toolbar.Button
        {...blockMenu.trigger}
        ref={(button: HTMLButtonElement) => {
          blockButton = button;
        }}
        class="culmen-document-editor__block"
        aria-label={blockLabel()}
        disabled={isTable()}
      >
        {blockName(block(), t)}
        <Icon icon={chevronDownIcon} size="sm" decorative />
      </Toolbar.Button>
      <Toolbar.Separator />
      <For each={styles}>
        {({ style, icon, keys }) => (
          <ToolButton
            icon={icon}
            aria-label={t(`documentEditor.${style}`)}
            aria-keyshortcuts={keys}
            aria-pressed={pressed(props.state?.styles[style])}
            disabled={isCode()}
            onClick={(event) => props.onRun({ type: "style", style }, event)}
          />
        )}
      </For>
      <ToolButton
        ref={props.linkRef}
        icon={linkIcon}
        aria-label={t("documentEditor.link")}
        aria-keyshortcuts="Control+K Meta+K"
        aria-haspopup="dialog"
        aria-pressed={pressed(props.state?.link !== null && props.state?.link !== undefined)}
        disabled={isCode()}
        onClick={() => props.onLink()}
      />
      <Show when={props.onComment}>
        <ToolButton
          icon={commentIcon}
          aria-label={t("documentEditor.comment")}
          aria-keyshortcuts="Control+Alt+M Meta+Alt+M"
          disabled={!props.state?.canComment}
          onClick={(event) => props.onComment?.(event)}
        />
      </Show>
      <Toolbar.Separator />
      <For each={lists}>
        {({ list, icon, keys }) => (
          <ToolButton
            icon={icon}
            aria-label={t(`documentEditor.${list}`)}
            aria-keyshortcuts={keys}
            aria-pressed={pressed(props.state?.list === list)}
            disabled={isTable()}
            onClick={(event) => props.onRun({ type: "list", list }, event)}
          />
        )}
      </For>
      <ToolButton
        icon={quoteIcon}
        aria-label={t("documentEditor.quote")}
        aria-pressed={pressed(props.state?.isQuote)}
        disabled={isTable()}
        onClick={(event) => props.onRun({ type: "quote" }, event)}
      />
      <Toolbar.Separator />
      <Show
        when={isTable()}
        fallback={
          <ToolButton
            icon={tableIcon}
            aria-label={t("documentEditor.insertTable")}
            onClick={(event) => props.onRun({ type: "table" }, event)}
          />
        }
      >
        <Toolbar.Button
          {...tableMenu.trigger}
          ref={(button: HTMLButtonElement) => {
            tableButton = button;
          }}
          class="culmen-document-editor__block"
          aria-label={t("documentEditor.table")}
          aria-pressed="true"
        >
          <Icon icon={tableIcon} size="sm" decorative />
          <Icon icon={chevronDownIcon} size="sm" decorative />
        </Toolbar.Button>
      </Show>
      <ToolButton
        icon={imageIcon}
        aria-label={t("documentEditor.image")}
        aria-haspopup="dialog"
        aria-pressed={pressed(props.state !== undefined && props.state.image !== null)}
        disabled={isCode()}
        onClick={() => props.onImage()}
      />
      <ToolButton
        icon={removeIcon}
        aria-label={t("documentEditor.rule")}
        disabled={isTable()}
        onClick={(event) => props.onRun({ type: "rule" }, event)}
      />
      <Toolbar.Separator />
      <ToolButton
        icon={undoIcon}
        aria-label={t("documentEditor.undo")}
        aria-keyshortcuts="Control+Z Meta+Z"
        disabled={!props.state?.canUndo}
        onClick={(event) => props.onRun({ type: "undo" }, event)}
      />
      <ToolButton
        icon={redoIcon}
        aria-label={t("documentEditor.redo")}
        aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z"
        disabled={!props.state?.canRedo}
        onClick={(event) => props.onRun({ type: "redo" }, event)}
      />
      <Show when={blockMenu.loaded()} keyed>
        {({ BlockMenu }) => (
          <BlockMenu
            anchor={blockButton}
            open={blockMenu.open()}
            onClose={blockMenu.close}
            finalFocus={menuFocus}
            label={blockLabel()}
            block={block()}
            onRun={runFromMenu}
          />
        )}
      </Show>
      <Show when={isTable() && tableMenu.loaded()} keyed>
        {({ TableMenu }) => (
          <TableMenu
            anchor={tableButton}
            open={tableMenu.open()}
            onClose={tableMenu.close}
            finalFocus={menuFocus}
            label={t("documentEditor.table")}
            block={block()}
            onRun={runFromMenu}
          />
        )}
      </Show>
    </Toolbar.Root>
  );
}
