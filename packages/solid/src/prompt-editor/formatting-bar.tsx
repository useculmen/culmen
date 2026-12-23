import { For } from "solid-js";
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
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Toolbar } from "../toolbar/toolbar.tsx";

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

export interface FormattingBarProps {
  id: string;
  disabled: boolean;
  onFormat: (format: PromptFormat) => void;
}

export function FormattingBar(props: FormattingBarProps) {
  const { t } = useMessages(promptEditorMessages);
  return (
    <Toolbar.Root
      id={props.id}
      class="culmen-prompt-editor__formatting"
      aria-label={t("promptEditor.formatting")}
      onPointerDown={(event) => event.preventDefault()}
      onMouseDown={(event) => event.preventDefault()}
    >
      <For each={promptFormats}>
        {(format) => (
          <Toolbar.Button
            class="culmen-prompt-editor__format"
            aria-label={t(`promptEditor.${format}`)}
            aria-keyshortcuts={shortcuts[format]}
            disabled={props.disabled}
            onClick={() => props.onFormat(format)}
          >
            <Icon icon={icons[format]} size="sm" decorative />
          </Toolbar.Button>
        )}
      </For>
    </Toolbar.Root>
  );
}
