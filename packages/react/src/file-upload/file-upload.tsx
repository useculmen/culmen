"use client";

import { attributeChange, fileUploadMessages } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { fileTypeIcon, uploadIcon } from "@culmen/icons";
import {
  FileInput,
  FileInputDropzone,
  FileInputItem,
  FileInputItemRemove,
  FileInputList,
  FileInputTrigger,
  formatFileSize,
  relativePath,
} from "@ui-sdk/react/file-input";
import type { ComponentProps, MouseEvent } from "react";
import { flushSync } from "react-dom";
import { buttonLook } from "../button/look.ts";
import { defined } from "../defined.ts";
import { Field } from "../field/field.tsx";
import { FilePreview } from "../file-preview/file-preview.tsx";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { useNotice } from "../speak.ts";
import type { FileUploadProps, FileUploadRejection, FileUploadStatus } from "./types.ts";

const Cross = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M4 4l8 8M12 4l-8 8" />
  </svg>
);

const Thumbnail = ({ name, src }: { name: string; src: string | File | undefined }) =>
  src ? (
    <FilePreview fileName={name} src={src} />
  ) : (
    <Icon icon={fileTypeIcon(name)} className="culmen-file-upload__file-icon" decorative />
  );

function Problem({ name, children }: { name: string; children: string }) {
  return (
    <span role="status" ref={useNotice(() => `${name}: ${children}`)}>
      {children}
    </span>
  );
}

interface SendingProps {
  name: string;
  status: FileUploadStatus | undefined;
  disabled: boolean;
  onRetry: (() => void) | undefined;
}

function Sending({ name, status, disabled, onRetry }: SendingProps) {
  const { t } = useMessages(fileUploadMessages);
  const retry = (event: MouseEvent<HTMLButtonElement>) => {
    const button = event.currentTarget;
    const row = button.closest(".culmen-file-upload__item")!;
    flushSync(() => onRetry?.());
    if (!button.isConnected) row.querySelector<HTMLElement>(".culmen-file-upload__remove")?.focus();
  };
  if (status?.error)
    return (
      <span className="culmen-file-upload__problem">
        <Problem name={name}>{status.error}</Problem>
        {onRetry && (
          <button
            {...buttonLook({ variant: "ghost", size: "sm" })}
            type="button"
            disabled={disabled}
            aria-label={t("fileUpload.retryFile", { name })}
            onClick={retry}
          >
            {t("fileUpload.retry")}
          </button>
        )}
      </span>
    );
  if (status?.progress === undefined || status.progress >= 1) return null;
  return (
    <progress
      className="culmen-file-upload__progress"
      value={status.progress}
      aria-label={t("fileUpload.uploading", { name })}
    />
  );
}

export function FileUpload({
  required = false,
  disabled = false,
  invalid = false,
  label,
  description,
  error,
  className,
  id,
  "aria-describedby": describedBy,
  name,
  accept,
  multiple,
  maxFiles,
  minFileSize,
  maxFileSize,
  value,
  defaultValue,
  onValueChange,
  directory,
  status,
  onRetry,
  savedFiles = [],
  onRemoveSavedFile,
  onReject,
  dropLabel,
  browseLabel,
  filesLabel,
  removeLabel,
  ...rest
}: FileUploadProps) {
  const { t, locale } = useMessages(fileUploadMessages);
  const removeText = (file: string) =>
    removeLabel?.(file) ?? t("fileUpload.remove", { name: file });
  const removeSaved = (saved: string, event: MouseEvent<HTMLButtonElement>) => {
    const row = event.currentTarget.closest("li")!;
    const root = row.closest(".culmen-file-upload")!;
    const beside = (row.nextElementSibling ?? row.previousElementSibling)?.querySelector("button");
    flushSync(() => onRemoveSavedFile?.(saved, changeFrom("remove-press", event.nativeEvent)));
    if (row.isConnected) return;
    (beside ?? root.querySelector<HTMLElement>(".culmen-file-upload__trigger"))?.focus();
  };
  return (
    <Field
      className={className}
      control={{ id, "aria-describedby": describedBy }}
      label={label}
      description={description}
      error={error}
      required={required}
      disabled={disabled}
      invalid={invalid}
    >
      {(control) => (
        <FileInput
          {...defined({
            name,
            accept,
            multiple,
            directory,
            maxFiles,
            minSize: minFileSize,
            maxSize: maxFileSize,
            value,
            defaultValue,
          })}
          className="culmen-file-upload"
          required={required && savedFiles.length === 0}
          disabled={disabled}
          onValueChange={(files, details) =>
            onValueChange?.(files as File[], attributeChange(details))
          }
          onReject={(rejected) => onReject?.(rejected as FileUploadRejection[])}
        >
          <FileInputDropzone className="culmen-file-upload__dropzone">
            <Icon icon={uploadIcon} className="culmen-file-upload__icon" decorative />
            <p className="culmen-file-upload__drop-label">
              {dropLabel ?? t("fileUpload.dropLabel")}
            </p>
            <FileInputTrigger
              {...(rest as ComponentProps<typeof FileInputTrigger>)}
              id={control.id}
              aria-labelledby={`${control["aria-labelledby"]} ${control.id}`}
              aria-describedby={control["aria-describedby"]}
              aria-invalid={control["aria-invalid"]}
              {...buttonLook({
                variant: "outline",
                size: "sm",
                className: "culmen-file-upload__trigger",
              })}
            >
              {browseLabel ?? t("fileUpload.browse")}
            </FileInputTrigger>
          </FileInputDropzone>
          {savedFiles.length > 0 && (
            <ul className="culmen-file-upload__list" aria-label={t("fileUpload.saved")}>
              {savedFiles.map((saved) => (
                <li key={saved.id} className="culmen-file-upload__item">
                  <Thumbnail name={saved.name} src={saved.src} />
                  {saved.href ? (
                    <a className="culmen-file-upload__name" href={saved.href}>
                      {saved.name}
                    </a>
                  ) : (
                    <span className="culmen-file-upload__name">{saved.name}</span>
                  )}
                  {saved.size !== undefined && (
                    <span className="culmen-file-upload__size">
                      {formatFileSize(saved.size, locale)}
                    </span>
                  )}
                  {onRemoveSavedFile && (
                    <button
                      className="culmen-file-upload__remove"
                      type="button"
                      disabled={disabled}
                      aria-label={removeText(saved.name)}
                      onClick={(event) => removeSaved(saved.id, event)}
                    >
                      <Cross />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          <FileInputList
            className="culmen-file-upload__list"
            aria-label={filesLabel ?? t("fileUpload.files")}
          >
            <FileInputItem className="culmen-file-upload__item">
              {({ file }) => (
                <>
                  <Thumbnail
                    name={file.name}
                    src={file.type.startsWith("image/") ? file : undefined}
                  />
                  <span className="culmen-file-upload__name">{relativePath(file)}</span>
                  <span className="culmen-file-upload__size">
                    {formatFileSize(file.size, locale)}
                  </span>
                  <FileInputItemRemove
                    className="culmen-file-upload__remove"
                    aria-label={removeText(relativePath(file))}
                  >
                    <Cross />
                  </FileInputItemRemove>
                  <Sending
                    name={relativePath(file)}
                    status={status?.(file)}
                    disabled={disabled}
                    onRetry={onRetry && (() => onRetry(file))}
                  />
                </>
              )}
            </FileInputItem>
          </FileInputList>
        </FileInput>
      )}
    </Field>
  );
}
