import { merge } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  FileInput,
  FileInputDropzone,
  FileInputItem,
  FileInputItemRemove,
  FileInputList,
  FileInputTrigger,
  formatFileSize,
} from "@ui-sdk/solid/file-input";
import {
  fileUploadMessages,
  attributeChange,
  type ChangeDetails,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/file-upload";
import { fileTypeIcon, uploadIcon } from "@culmen/icons";
import { Field } from "../field/field.tsx";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";

type FileUploadSpecProps = SpecProps<typeof spec>;

export interface FileUploadRejection {
  file: File;
  reasons: readonly string[];
}

export interface FileUploadProps extends FileUploadSpecProps {
  class?: string;
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  name?: string;
  accept?: string | readonly string[];
  multiple?: boolean;
  maxFiles?: number;
  minSize?: number;
  maxSize?: number;
  value?: File[];
  defaultValue?: File[];
  onValueChange?: (files: File[], details: ChangeDetails) => void;
  onReject?: (rejected: FileUploadRejection[]) => void;
  prompt?: string;
  browseLabel?: string;
  filesLabel?: string;
  removeLabel?: (name: string) => string;
}

export function FileUpload(props: FileUploadProps) {
  const { t } = useMessages(fileUploadMessages);
  const merged = merge({ required: false, disabled: false, invalid: false } as const, props);
  const options = () =>
    Object.fromEntries(
      Object.entries({
        name: merged.name,
        accept: merged.accept,
        multiple: merged.multiple,
        maxFiles: merged.maxFiles,
        minSize: merged.minSize,
        maxSize: merged.maxSize,
        value: merged.value,
        defaultValue: merged.defaultValue,
      }).filter(([, value]) => value !== undefined),
    );
  return (
    <Field
      class={merged.class}
      label={merged.label}
      description={merged.description}
      error={merged.error}
      required={merged.required}
      disabled={merged.disabled}
      invalid={merged.invalid}
    >
      {(control) => (
        <FileInput
          {...options()}
          class="culmen-file-upload"
          required={merged.required}
          disabled={merged.disabled}
          onValueChange={(value: File[], details: ChangeDetails) =>
            merged.onValueChange?.(value, attributeChange(details))
          }
          onReject={(rejected: FileUploadRejection[]) => merged.onReject?.(rejected)}
        >
          <FileInputDropzone class="culmen-file-upload__dropzone">
            <Icon icon={uploadIcon} class="culmen-file-upload__icon" decorative />
            <p class="culmen-file-upload__prompt">{merged.prompt ?? t("fileUpload.prompt")}</p>
            <FileInputTrigger
              id={control.id}
              aria-labelledby={`${control["aria-labelledby"]} ${control.id}`}
              aria-describedby={control["aria-describedby"]}
              aria-invalid={control["aria-invalid"]}
              class="culmen-button culmen-file-upload__trigger"
              data-variant="outline"
              data-size="sm"
            >
              {merged.browseLabel ?? t("fileUpload.browse")}
            </FileInputTrigger>
          </FileInputDropzone>
          <FileInputList
            class="culmen-file-upload__list"
            aria-label={merged.filesLabel ?? t("fileUpload.files")}
          >
            <FileInputItem class="culmen-file-upload__item">
              {({ file }: { file: File }) => (
                <>
                  <Icon
                    icon={fileTypeIcon(file.name)}
                    class="culmen-file-upload__file-icon"
                    decorative
                  />
                  <span class="culmen-file-upload__name">{file.name}</span>
                  <span class="culmen-file-upload__size">{formatFileSize(file.size)}</span>
                  <FileInputItemRemove
                    class="culmen-file-upload__remove"
                    aria-label={
                      merged.removeLabel?.(file.name) ?? t("fileUpload.remove", { name: file.name })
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
