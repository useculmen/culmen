"use client";

import { documentEditorMessages } from "@culmen/core";
import type { DocumentImage } from "@culmen/core/engines/document";
import { createImageUpload } from "@culmen/core/engines/document-session";
import { useEffect, useRef, useState } from "react";
import { Button } from "../button/button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { EditorPanel, type EditorPanelProps } from "./editor-panel.tsx";

interface ImageFormProps {
  open: boolean;
  image: DocumentImage | null;
  file: File | undefined;
  onUpload: ((file: File) => Promise<string>) | undefined;
  onApply: (image: DocumentImage, event: Event) => boolean;
}

type Problem = "documentEditor.badImage" | "documentEditor.failedImage";

function ImageForm({ open, image, file: given, onUpload, onApply }: ImageFormProps) {
  const { t } = useMessages(documentEditorMessages);
  const [isChange] = useState(image !== null);
  const [file, setFile] = useState(given);
  const [address, setAddress] = useState(image?.src ?? "");
  const [description, setDescription] = useState(image?.alt ?? "");
  const [problem, setProblem] = useState<Problem>();
  const [isUploading, setUploading] = useState(false);
  const [upload] = useState(createImageUpload);
  const picker = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    return () => {
      upload.leave();
      setUploading(false);
    };
  }, [open, upload]);

  const apply = async (event: Event) => {
    const alt = description.trim();
    if (!file || !onUpload) {
      if (!onApply({ src: address, alt }, event)) setProblem("documentEditor.badImage");
      return;
    }
    setUploading(true);
    const sent = await upload.send(file, onUpload);
    if (!sent) return;
    setUploading(false);
    const { src } = sent;
    if (src === null || !onApply({ src, alt }, event)) setProblem("documentEditor.failedImage");
  };

  return (
    <form
      className="culmen-document-editor__form"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (!isUploading) void apply(event.nativeEvent);
      }}
    >
      {file ? (
        <p className="culmen-document-editor__file">{file.name}</p>
      ) : (
        <TextField
          label={t("documentEditor.address")}
          type="text"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder="https://"
          value={address}
          invalid={problem !== undefined}
          error={problem && t(problem)}
          onValueChange={(next) => {
            setAddress(next);
            setProblem(undefined);
          }}
        />
      )}
      <TextField
        label={t("documentEditor.description")}
        description={t("documentEditor.descriptionHelp")}
        value={description}
        onValueChange={setDescription}
      />
      {file && problem && (
        <p className="culmen-document-editor__problem" role="alert">
          {t(problem)}
        </p>
      )}
      <div className="culmen-document-editor__form-actions">
        {onUpload && (
          <>
            <input
              ref={picker}
              type="file"
              accept="image/*"
              hidden
              onChange={(event) => {
                const input = event.currentTarget;
                const [chosen] = input.files ?? [];
                input.value = "";
                if (!chosen) return;
                setProblem(undefined);
                setFile(chosen);
              }}
            />
            <Button
              size="sm"
              variant="ghost"
              disabled={isUploading}
              onClick={() => picker.current!.click()}
            >
              {t(file ? "documentEditor.otherFile" : "documentEditor.chooseFile")}
            </Button>
          </>
        )}
        <Button size="sm" type="submit" loading={isUploading}>
          {t(isChange ? "documentEditor.applyLink" : "documentEditor.addImage")}
        </Button>
      </div>
    </form>
  );
}

export function ImagePanel({
  image,
  file,
  turn,
  onUpload,
  onApply,
  ...panel
}: EditorPanelProps & Omit<ImageFormProps, "open"> & { turn: number }) {
  const { t } = useMessages(documentEditorMessages);
  return (
    <EditorPanel {...panel} label={t("documentEditor.image")}>
      <ImageForm
        key={turn}
        open={panel.open}
        image={image}
        file={file}
        onUpload={onUpload}
        onApply={onApply}
      />
    </EditorPanel>
  );
}
