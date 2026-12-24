import { createEffect, createSignal, For, onCleanup, Show, untrack } from "solid-js";
import { documentEditorMessages } from "@culmen/core";
import type { DocumentImage } from "@culmen/core/engines/document";
import { createImageUpload } from "@culmen/core/engines/document-session";
import { Button } from "../button/button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { EditorPanel, type EditorPanelProps } from "./editor-panel.tsx";

export interface ImagePanelProps extends EditorPanelProps {
  image: DocumentImage | null;
  file: File | undefined;
  onUpload: ((file: File) => Promise<string>) | undefined;
  onApply: (image: DocumentImage, event: Event) => boolean;
}

type Problem = "documentEditor.badImage" | "documentEditor.failedImage";

function ImageForm(props: ImagePanelProps) {
  const { t } = useMessages(documentEditorMessages);
  const start = untrack(() => ({ image: props.image, file: props.file }));
  const [file, setFile] = createSignal(start.file);
  const [address, setAddress] = createSignal(start.image?.src ?? "");
  const [description, setDescription] = createSignal(start.image?.alt ?? "");
  const [problem, setProblem] = createSignal<Problem>();
  const [isUploading, setUploading] = createSignal(false);
  let picker!: HTMLInputElement;
  const upload = createImageUpload();

  onCleanup(upload.leave);
  createEffect(
    () => props.open,
    (open) => {
      if (open) return;
      upload.leave();
      setUploading(false);
    },
  );

  const apply = async (event: Event) => {
    const chosen = file();
    const { onUpload, onApply } = props;
    const alt = description().trim();
    if (!chosen || !onUpload) {
      if (!onApply({ src: address(), alt }, event)) setProblem("documentEditor.badImage");
      return;
    }
    setUploading(true);
    const sent = await upload.send(chosen, onUpload);
    if (!sent) return;
    setUploading(false);
    const { src } = sent;
    if (src === null || !onApply({ src, alt }, event)) setProblem("documentEditor.failedImage");
  };

  return (
    <form
      class="culmen-document-editor__form"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (!isUploading()) void apply(event);
      }}
    >
      <Show
        when={file()}
        fallback={
          <TextField
            label={t("documentEditor.address")}
            type="text"
            inputmode="url"
            autocomplete="off"
            autocapitalize="off"
            spellcheck={false}
            placeholder="https://"
            value={address()}
            invalid={problem() !== undefined}
            error={problem() && t(problem()!)}
            onValueChange={(value) => {
              setAddress(value);
              setProblem(undefined);
            }}
          />
        }
      >
        {(chosen) => <p class="culmen-document-editor__file">{chosen().name}</p>}
      </Show>
      <TextField
        label={t("documentEditor.description")}
        description={t("documentEditor.descriptionHelp")}
        value={description()}
        onValueChange={setDescription}
      />
      <Show when={file() && problem()}>
        {(shown) => (
          <p class="culmen-document-editor__problem" role="alert">
            {t(shown())}
          </p>
        )}
      </Show>
      <div class="culmen-document-editor__form-actions">
        <Show when={props.onUpload}>
          <input
            ref={picker}
            type="file"
            accept="image/*"
            hidden
            onChange={(event) => {
              const [chosen] = event.currentTarget.files ?? [];
              event.currentTarget.value = "";
              if (!chosen) return;
              setProblem(undefined);
              setFile(chosen);
            }}
          />
          <Button size="sm" variant="ghost" disabled={isUploading()} onClick={() => picker.click()}>
            {t(file() ? "documentEditor.otherFile" : "documentEditor.chooseFile")}
          </Button>
        </Show>
        <Button size="sm" type="submit" loading={isUploading()}>
          {t(start.image ? "documentEditor.applyLink" : "documentEditor.addImage")}
        </Button>
      </div>
    </form>
  );
}

export function ImagePanel(props: ImagePanelProps) {
  const { t } = useMessages(documentEditorMessages);
  return (
    <EditorPanel
      anchor={props.anchor}
      open={props.open}
      finalFocus={props.finalFocus}
      onClose={props.onClose}
      label={t("documentEditor.image")}
    >
      <For each={[props.file]}>{() => <ImageForm {...props} />}</For>
    </EditorPanel>
  );
}
