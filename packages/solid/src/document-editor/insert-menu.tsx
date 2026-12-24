import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import { documentEditorMessages, matchesPromptOption } from "@culmen/core";
import type { DocumentEditorHandle } from "@culmen/core/engines/document";
import { documentInserts, type DocumentInsertName } from "@culmen/core/engines/document-session";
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

export interface InsertMenuProps {
  handle: DocumentEditorHandle;
  isTable: boolean;
  onImage: () => void;
}

const icons: Record<DocumentInsertName, IconSource> = {
  heading1: headingIcon,
  heading2: headingIcon,
  heading3: headingIcon,
  paragraph: typographyIcon,
  bullet: listIcon,
  ordered: listNumbersIcon,
  task: taskIcon,
  table: tableIcon,
  image: imageIcon,
  quote: quoteIcon,
  code: codeIcon,
  rule: removeIcon,
};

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
  const inserts = createMemo(() => documentInserts(props.isTable, t));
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
                      <Icon
                        class="culmen-menu__icon"
                        icon={icons[insert().value]}
                        size="sm"
                        decorative
                      />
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
