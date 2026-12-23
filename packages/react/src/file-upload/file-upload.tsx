"use client";

import { attributeChange, fileUploadMessages } from "@culmen/core";
import { fileTypeIcon, uploadIcon } from "@culmen/icons";
import {
  FileInput,
  FileInputDropzone,
  FileInputItem,
  FileInputItemRemove,
  FileInputList,
  FileInputTrigger,
  formatFileSize,
} from "@ui-sdk/react/file-input";
import { buttonLook } from "../button/look.ts";
import { defined } from "../defined.ts";
import { Field } from "../field/field.tsx";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { FileUploadProps, FileUploadRejection } from "./types.ts";

export function FileUpload({
  required = false,
  disabled = false,
  invalid = false,
  label,
  description,
  error,
  className,
  name,
  accept,
  multiple,
  maxFiles,
  minSize,
  maxSize,
  value,
  defaultValue,
  onValueChange,
  onReject,
  prompt,
  browseLabel,
  filesLabel,
  removeLabel,
}: FileUploadProps) {
  const { t } = useMessages(fileUploadMessages);
  return (
    <Field
      className={className}
      label={label}
      description={description}
      error={error}
      required={required}
      disabled={disabled}
      invalid={invalid}
    >
      {(control) => (
        <FileInput
          {...defined({ name, accept, multiple, maxFiles, minSize, maxSize, value, defaultValue })}
          className="culmen-file-upload"
          required={required}
          disabled={disabled}
          onValueChange={(files, details) =>
            onValueChange?.(files as File[], attributeChange(details))
          }
          onReject={(rejected) => onReject?.(rejected as FileUploadRejection[])}
        >
          <FileInputDropzone className="culmen-file-upload__dropzone">
            <Icon icon={uploadIcon} className="culmen-file-upload__icon" decorative />
            <p className="culmen-file-upload__prompt">{prompt ?? t("fileUpload.prompt")}</p>
            <FileInputTrigger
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
          <FileInputList
            className="culmen-file-upload__list"
            aria-label={filesLabel ?? t("fileUpload.files")}
          >
            <FileInputItem className="culmen-file-upload__item">
              {({ file }) => (
                <>
                  <Icon
                    icon={fileTypeIcon(file.name)}
                    className="culmen-file-upload__file-icon"
                    decorative
                  />
                  <span className="culmen-file-upload__name">{file.name}</span>
                  <span className="culmen-file-upload__size">{formatFileSize(file.size)}</span>
                  <FileInputItemRemove
                    className="culmen-file-upload__remove"
                    aria-label={
                      removeLabel?.(file.name) ?? t("fileUpload.remove", { name: file.name })
                    }
                  >
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M4 4l8 8M12 4l-8 8" />
                    </svg>
                  </FileInputItemRemove>
                </>
              )}
            </FileInputItem>
          </FileInputList>
        </FileInput>
      )}
    </Field>
  );
}
