"use client";

import { isComposingKey } from "@culmen/core/controls";
import { memoryPanelMessages, type ChangeDetails } from "@culmen/core";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "../button/button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { useNotice } from "../speak.ts";
import { TextArea } from "../text-area/text-area.tsx";
import type { Saving } from "./types.ts";

export interface EditorProps {
  text: string;
  onSave: (text: string, event: Event) => { details: ChangeDetails; saving: Saving };
  onClose: (returnsFocus: boolean) => void;
}

function Problem({ children }: { children: string }) {
  const region = useNotice<HTMLParagraphElement>();
  return (
    <p className="culmen-memory-panel__problem" role="status" ref={region}>
      {children}
    </p>
  );
}

const save = async (
  { onSave }: Pick<EditorProps, "onSave">,
  written: string,
  event: Event,
): Promise<"saved" | "refused" | "failed"> => {
  try {
    const { details, saving } = onSave(written, event);
    await saving;
    return details.canceled ? "refused" : "saved";
  } catch {
    return "failed";
  }
};

export function Editor({ text: given, onSave, onClose }: EditorProps) {
  const { t } = useMessages(memoryPanelMessages);
  const [text, setText] = useState(given);
  const [status, setStatus] = useState<"idle" | "saving" | "failed">("idle");
  const form = useRef<HTMLFormElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const saving = useRef(false);
  const isSaving = status === "saving";
  useEffect(() => field.current!.focus(), []);

  const close = () => {
    if (!saving.current) onClose(true);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const written = text.trim();
    if (saving.current) return;
    if (written === "") return field.current!.focus();
    if (written === given) return onClose(true);
    saving.current = true;
    setStatus("saving");
    const result = await save({ onSave }, written, event.nativeEvent);
    saving.current = false;
    setStatus(result === "failed" ? "failed" : "idle");
    const active = document.activeElement;
    if (result === "saved")
      onClose(!!form.current && (active === document.body || form.current.contains(active)));
  };

  return (
    <form
      className="culmen-memory-panel__editor"
      ref={form}
      aria-busy={isSaving ? "true" : undefined}
      onSubmit={submit}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || isComposingKey(event.nativeEvent)) return;
        event.preventDefault();
        event.stopPropagation();
        close();
      }}
    >
      <TextArea
        ref={field}
        label={t("memoryPanel.write")}
        rows={2}
        grow
        readOnly={isSaving}
        submitShortcut="mod+enter"
        value={text}
        onValueChange={setText}
      />
      {status === "failed" && <Problem>{t("memoryPanel.failed")}</Problem>}
      <div className="culmen-memory-panel__actions">
        <Button
          className="culmen-memory-panel__save"
          type="submit"
          size="sm"
          aria-disabled={isSaving ? "true" : undefined}
        >
          {t("memoryPanel.save")}
        </Button>
        <Button
          className="culmen-memory-panel__cancel"
          variant="ghost"
          size="sm"
          aria-disabled={isSaving ? "true" : undefined}
          onClick={close}
        >
          {t("memoryPanel.cancel")}
        </Button>
      </div>
    </form>
  );
}
