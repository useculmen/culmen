import { isComposingKey } from "@culmen/core/controls";
import { createSignal, onCleanup, onSettled, Show, untrack } from "solid-js";
import { memoryPanelMessages, type ChangeDetails } from "@culmen/core";
import { Button } from "../button/button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createNotice } from "../speaker.ts";
import { TextArea } from "../text-area/text-area.tsx";

export type Saving = void | Promise<void>;

interface Save {
  details: ChangeDetails;
  saving: Saving;
}

export interface EditorProps {
  text: string;
  onSave: (text: string, event: Event) => Save;
  onClose: (returnsFocus: boolean) => void;
}

export function Editor(props: EditorProps) {
  const { t } = useMessages(memoryPanelMessages);
  const [text, setText] = createSignal(untrack(() => props.text));
  const [isSaving, setIsSaving] = createSignal(false);
  const [hasFailed, setHasFailed] = createSignal(false);
  let form!: HTMLFormElement;
  let isGone = false;
  onSettled(() => form.querySelector("textarea")!.focus());
  onCleanup(() => {
    isGone = true;
  });

  const close = () => {
    if (!isSaving()) props.onClose(true);
  };

  const isSaved = async (written: string, event: Event) => {
    const { details, saving } = props.onSave(written, event);
    await saving;
    return !details.canceled;
  };

  const save = async (event: SubmitEvent) => {
    event.preventDefault();
    const written = text().trim();
    if (isSaving()) return;
    if (written === "") return form.querySelector("textarea")!.focus();
    if (written === props.text) return props.onClose(true);
    setIsSaving(true);
    setHasFailed(false);
    const result = await isSaved(written, event).catch(() => "failed" as const);
    if (isGone) return;
    setIsSaving(false);
    setHasFailed(result === "failed");
    const active = document.activeElement;
    if (result === true) props.onClose(active === document.body || form.contains(active));
  };

  return (
    <form
      class="culmen-memory-panel__editor"
      ref={form}
      aria-busy={isSaving() ? "true" : undefined}
      onSubmit={save}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || isComposingKey(event)) return;
        event.preventDefault();
        event.stopPropagation();
        close();
      }}
    >
      <TextArea
        label={t("memoryPanel.write")}
        rows={2}
        grow
        readonly={isSaving()}
        submitShortcut="mod+enter"
        value={text()}
        onValueChange={setText}
      />
      <Show when={hasFailed()}>
        <p class="culmen-memory-panel__problem" role="status" ref={createNotice()}>
          {t("memoryPanel.failed")}
        </p>
      </Show>
      <div class="culmen-memory-panel__actions">
        <Button
          class="culmen-memory-panel__save"
          type="submit"
          size="sm"
          aria-disabled={isSaving() ? "true" : undefined}
        >
          {t("memoryPanel.save")}
        </Button>
        <Button
          class="culmen-memory-panel__cancel"
          variant="ghost"
          size="sm"
          aria-disabled={isSaving() ? "true" : undefined}
          onClick={close}
        >
          {t("memoryPanel.cancel")}
        </Button>
      </div>
    </form>
  );
}
