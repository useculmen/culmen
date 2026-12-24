"use client";

import { documentEditorMessages } from "@culmen/core";
import { useState } from "react";
import { Button } from "../button/button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { EditorPanel, type EditorPanelProps } from "./editor-panel.tsx";

interface LinkFormProps {
  href: string | null;
  onApply: (href: string | null, event: Event) => boolean;
  onClose: () => void;
}

function LinkForm({ href, onApply, onClose }: LinkFormProps) {
  const { t } = useMessages(documentEditorMessages);
  const [draft, setDraft] = useState<{ href: string | null; address: string }>();
  const [isRefused, setRefused] = useState(false);
  const address = draft && draft.href === href ? draft.address : (href ?? "");
  const apply = (next: string | null, event: Event) => {
    if (onApply(next, event)) onClose();
    else setRefused(true);
  };
  return (
    <form
      className="culmen-document-editor__form"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        apply(address.trim(), event.nativeEvent);
      }}
    >
      <TextField
        label={t("documentEditor.address")}
        type="text"
        inputMode="url"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        placeholder="https://"
        value={address}
        invalid={isRefused}
        error={isRefused ? t("documentEditor.badAddress") : undefined}
        onValueChange={(next) => {
          setDraft({ href, address: next });
          setRefused(false);
        }}
      />
      <div className="culmen-document-editor__form-actions">
        {href !== null && (
          <Button size="sm" variant="ghost" onClick={(event) => apply(null, event.nativeEvent)}>
            {t("documentEditor.removeLink")}
          </Button>
        )}
        <Button size="sm" type="submit">
          {t("documentEditor.applyLink")}
        </Button>
      </div>
    </form>
  );
}

export function LinkPanel({
  href,
  onApply,
  ...panel
}: EditorPanelProps & Pick<LinkFormProps, "href" | "onApply">) {
  const { t } = useMessages(documentEditorMessages);
  return (
    <EditorPanel {...panel} label={t("documentEditor.link")}>
      <LinkForm href={href} onApply={onApply} onClose={panel.onClose} />
    </EditorPanel>
  );
}
