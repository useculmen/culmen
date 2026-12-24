import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import { documentEditorMessages, matchesPromptOption } from "@culmen/core";
import type { DocumentCommand, DocumentEditorHandle } from "@culmen/core/engines/document";
import {
  codeIcon,
  imageIcon,
  listIcon,
  listNumbersIcon,
  quoteIcon,
  removeIcon,
  tableIcon,
  taskIcon,
  typographyIcon,
  headingIcon,
  type IconSource,
} from "@culmen/icons";
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuItem,
  TriggerMenuList,
  TriggerMenuStatus,
} from "@ui-sdk/solid/trigger-menu";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { blockName } from "./block-name.ts";

export interface InsertMenuProps {
  handle: DocumentEditorHandle;
  isTable: boolean;
  onImage: () => void;
}

interface Insert {
  value: string;
  label: string;
  icon: IconSource;
  command: DocumentCommand | null;
}

const statusDelay = 350;

function Settled(props: { text: string }) {
  const [spoken, setSpoken] = createSignal("");
  createEffect(
    () => props.text,
    (text) => {
      if (text === "") return void setSpoken("");
      const timer = setTimeout(() => setSpoken(text), statusDelay);
      return () => clearTimeout(timer);
    },
  );
  return <>{spoken()}</>;
}

export function InsertMenu(props: InsertMenuProps) {
  const { t } = useMessages(documentEditorMessages);
  const inserts = createMemo((): readonly Insert[] => {
    const image: Insert = {
      value: "image",
      label: t("documentEditor.image"),
      icon: imageIcon,
      command: null,
    };
    if (props.isTable) return [image];
    return [
      ...(["heading1", "heading2", "heading3", "paragraph"] as const).map((block) => ({
        value: block,
        label: blockName(block, t),
        icon: block === "paragraph" ? typographyIcon : headingIcon,
        command: { type: "block", block } as const,
      })),
      ...(["bullet", "ordered", "task"] as const).map((list) => ({
        value: list,
        label: t(`documentEditor.${list}`),
        icon: { bullet: listIcon, ordered: listNumbersIcon, task: taskIcon }[list],
        command: { type: "list", list } as const,
      })),
      {
        value: "table",
        label: t("documentEditor.newTable"),
        icon: tableIcon,
        command: { type: "table" },
      },
      image,
      {
        value: "quote",
        label: t("documentEditor.quote"),
        icon: quoteIcon,
        command: { type: "quote" },
      },
      {
        value: "code",
        label: blockName("code", t),
        icon: codeIcon,
        command: { type: "block", block: "code" },
      },
      {
        value: "rule",
        label: t("documentEditor.rule"),
        icon: removeIcon,
        command: { type: "rule" },
      },
    ];
  });
  return (
    <TriggerMenu
      editor={props.handle.editor}
      triggers={[
        {
          char: "/",
          boundary: "line",
          spaces: 3,
          items: [...inserts()],
          filter: (item, query) => matchesPromptOption(item, query),
        },
      ]}
      onSelect={(value, details) => {
        details.preventDefault();
        const chosen = inserts().find((insert) => insert.value === value);
        if (!chosen) return;
        props.handle.runInstead(details.match, chosen.command, details.event);
        if (!chosen.command) props.onImage();
      }}
    >
      <TriggerMenuContent class="culmen-menu culmen-document-editor__menu">
        <TriggerMenuList aria-label={t("documentEditor.insert")}>
          {(state) => (
            <For each={state.items as readonly { value: string }[]} keyed={({ value }) => value}>
              {(item) => (
                <Show when={inserts().find(({ value }) => value === item().value)}>
                  {(insert) => (
                    <TriggerMenuItem
                      class="culmen-menu__item"
                      value={insert().value}
                      label={insert().label}
                    >
                      <Icon class="culmen-menu__icon" icon={insert().icon} size="sm" decorative />
                      {insert().label}
                    </TriggerMenuItem>
                  )}
                </Show>
              )}
            </For>
          )}
        </TriggerMenuList>
      </TriggerMenuContent>
      <TriggerMenuStatus class="culmen-visually-hidden">
        {(state) => (
          <Settled text={state.open ? t("documentEditor.options", { count: state.count }) : ""} />
        )}
      </TriggerMenuStatus>
    </TriggerMenu>
  );
}
