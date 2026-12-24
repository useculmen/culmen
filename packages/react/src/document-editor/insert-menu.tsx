"use client";

import { documentEditorMessages, matchesPromptOption } from "@culmen/core";
import type { DocumentEditorHandle } from "@culmen/core/engines/document";
import { documentInserts, type DocumentInsertName } from "@culmen/core/engines/document-session";
import {
  codeIcon,
  headingIcon,
  imageIcon,
  listIcon,
  listNumbersIcon,
  quoteIcon,
  removeIcon,
  tableIcon,
  taskIcon,
  typographyIcon,
  type IconSource,
} from "@culmen/icons";
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuItem,
  TriggerMenuList,
  TriggerMenuStatus,
  type TriggerDefinition,
} from "@ui-sdk/react/trigger-menu";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";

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

export interface InsertMenuProps {
  handle: DocumentEditorHandle;
  isTable: boolean;
  onImage: () => void;
}

const statusDelay = 350;

function Settled({ text }: { text: string }) {
  const [settled, setSettled] = useState("");
  if (text === "" && settled !== "") setSettled("");
  useEffect(() => {
    if (text === "") return undefined;
    const timer = setTimeout(() => setSettled(text), statusDelay);
    return () => clearTimeout(timer);
  }, [text]);
  return text === "" ? "" : settled;
}

export function InsertMenu({ handle, isTable, onImage }: InsertMenuProps) {
  const { t } = useMessages(documentEditorMessages);
  const inserts = useMemo(() => documentInserts(isTable, t), [isTable, t]);
  const triggers = useMemo(
    (): TriggerDefinition<DocumentInsertName>[] => [
      {
        char: "/",
        boundary: "line",
        spaces: 3,
        items: [...inserts],
        filter: (item, query) => matchesPromptOption(item, query),
      },
    ],
    [inserts],
  );
  return (
    <TriggerMenu
      editor={handle.editor}
      triggers={triggers}
      onSelect={(value, details) => {
        details.preventDefault();
        const chosen = inserts.find((insert) => insert.value === value);
        if (!chosen) return;
        handle.runInstead(details.match, chosen.command, details.event);
        if (!chosen.command) onImage();
      }}
    >
      <TriggerMenuContent className="culmen-menu culmen-document-editor__menu">
        <TriggerMenuList aria-label={t("documentEditor.insert")}>
          {(state) =>
            (state.items as readonly { value: DocumentInsertName; label: string }[]).map(
              ({ value, label }) => (
                <TriggerMenuItem
                  key={value}
                  className="culmen-menu__item"
                  value={value}
                  label={label}
                >
                  <Icon className="culmen-menu__icon" icon={icons[value]} size="sm" decorative />
                  {label}
                </TriggerMenuItem>
              ),
            )
          }
        </TriggerMenuList>
      </TriggerMenuContent>
      <TriggerMenuStatus className="culmen-visually-hidden">
        {({ open, count }) => <Settled text={open ? t("documentEditor.options", { count }) : ""} />}
      </TriggerMenuStatus>
    </TriggerMenu>
  );
}
