"use client";

import { promptEditorMessages, promptFormats, type PromptFormat } from "@culmen/core";
import {
  boldIcon,
  codeIcon,
  italicIcon,
  linkIcon,
  listIcon,
  listNumbersIcon,
  quoteIcon,
  strikethroughIcon,
  type IconSource,
} from "@culmen/icons";
import type { SyntheticEvent } from "react";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Toolbar } from "../toolbar/index.ts";

const icons: Record<PromptFormat, IconSource> = {
  bold: boldIcon,
  italic: italicIcon,
  strikethrough: strikethroughIcon,
  code: codeIcon,
  link: linkIcon,
  list: listIcon,
  "list-numbers": listNumbersIcon,
  quote: quoteIcon,
};

const shortcuts: Partial<Record<PromptFormat, string>> = {
  bold: "Control+B Meta+B",
  italic: "Control+I Meta+I",
  code: "Control+E Meta+E",
};

const keepFocus = (event: SyntheticEvent) => event.preventDefault();

export interface FormattingBarProps {
  id: string;
  disabled: boolean;
  onFormat: (format: PromptFormat) => void;
}

export function FormattingBar({ id, disabled, onFormat }: FormattingBarProps) {
  const { t } = useMessages(promptEditorMessages);
  return (
    <Toolbar.Root
      id={id}
      className="culmen-prompt-editor__formatting"
      aria-label={t("promptEditor.formatting")}
      onPointerDown={keepFocus}
      onMouseDown={keepFocus}
    >
      {promptFormats.map((format) => (
        <Toolbar.Button
          key={format}
          className="culmen-prompt-editor__format"
          aria-label={t(`promptEditor.${format}`)}
          aria-keyshortcuts={shortcuts[format]}
          disabled={disabled}
          onClick={() => onFormat(format)}
        >
          <Icon icon={icons[format]} size="sm" decorative />
        </Toolbar.Button>
      ))}
    </Toolbar.Root>
  );
}
