import { createSignal, Show } from "solid-js";
import { documentEditorMessages } from "@culmen/core";
import { Button } from "../button/button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { EditorPanel, type EditorPanelProps } from "./editor-panel.tsx";

export interface LinkPanelProps extends EditorPanelProps {
  href: string | null;
  onApply: (href: string | null, event: Event) => boolean;
}

function LinkForm(props: LinkPanelProps) {
  const { t } = useMessages(documentEditorMessages);
  const [address, setAddress] = createSignal(() => props.href ?? "");
  const [isRefused, setRefused] = createSignal(false);
  const apply = (href: string | null, event: Event) => {
    if (props.onApply(href, event)) props.onClose();
    else setRefused(true);
  };
  return (
    <form
      class="culmen-document-editor__form"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        apply(address().trim(), event);
      }}
    >
      <TextField
        label={t("documentEditor.address")}
        type="text"
        inputmode="url"
        autocomplete="off"
        autocapitalize="off"
        spellcheck={false}
        placeholder="https://"
        value={address()}
        invalid={isRefused()}
        error={isRefused() ? t("documentEditor.badAddress") : undefined}
        onValueChange={(value) => {
          setAddress(value);
          setRefused(false);
        }}
      />
      <div class="culmen-document-editor__form-actions">
        <Show when={props.href !== null}>
          <Button size="sm" variant="ghost" onClick={(event) => apply(null, event)}>
            {t("documentEditor.removeLink")}
          </Button>
        </Show>
        <Button size="sm" type="submit">
          {t("documentEditor.applyLink")}
        </Button>
      </div>
    </form>
  );
}

export function LinkPanel(props: LinkPanelProps) {
  const { t } = useMessages(documentEditorMessages);
  return (
    <EditorPanel
      anchor={props.anchor}
      open={props.open}
      finalFocus={props.finalFocus}
      onClose={props.onClose}
      label={t("documentEditor.link")}
    >
      <LinkForm {...props} />
    </EditorPanel>
  );
}
