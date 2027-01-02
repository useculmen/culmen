import { For, flush, merge, omit, Show, type ComponentProps } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  FileInput,
  FileInputDropzone,
  FileInputItem,
  FileInputItemRemove,
  FileInputList,
  FileInputTrigger,
  formatFileSize,
  relativePath,
} from "@ui-sdk/solid/file-input";
import {
  fileUploadMessages,
  attributeChange,
  type ChangeDetails,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/file-upload";
import { fileTypeIcon, uploadIcon } from "@culmen/icons";
import { changeFrom } from "../change.ts";
import { Field, type FieldControlIds } from "../field/field.tsx";
import { FilePreview } from "../file-preview/file-preview.tsx";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { createNotice } from "../speaker.ts";

type FileUploadSpecProps = SpecProps<typeof spec>;

export interface FileUploadRejection {
  file: File;
  reasons: readonly string[];
}

export interface FileUploadStatus {
  progress?: number;
  error?: string;
}

export interface SavedFile {
  id: string;
  name: string;
  size?: number;
  href?: string;
  src?: string;
}

export interface FileUploadProps
  extends
    FileUploadSpecProps,
    FieldControlIds,
    Omit<
      JSX.ButtonHTMLAttributes<HTMLButtonElement>,
      keyof FileUploadSpecProps | keyof FieldControlIds | "children" | "name" | "type" | "value"
    > {
  class?: string;
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  name?: string;
  accept?: string | readonly string[];
  multiple?: boolean;
  maxFiles?: number;
  minFileSize?: number;
  maxFileSize?: number;
  value?: File[];
  defaultValue?: File[];
  onValueChange?: (files: File[], details: ChangeDetails) => void;
  directory?: boolean;
  status?: (file: File) => FileUploadStatus | undefined;
  onRetry?: (file: File) => void;
  savedFiles?: readonly SavedFile[];
  onRemoveSavedFile?: (id: string, details: ChangeDetails) => void;
  onReject?: (rejected: FileUploadRejection[]) => void;
  dropLabel?: string;
  browseLabel?: string;
  filesLabel?: string;
  removeLabel?: (name: string) => string;
}

const Cross = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M4 4l8 8M12 4l-8 8" />
  </svg>
);

const Thumbnail = (props: { name: string; src: string | File | undefined }) => (
  <Show
    when={props.src}
    fallback={
      <Icon icon={fileTypeIcon(props.name)} class="culmen-file-upload__file-icon" decorative />
    }
  >
    {(src) => <FilePreview fileName={props.name} src={src()} />}
  </Show>
);

const isSending = (status: FileUploadStatus | undefined) =>
  status?.progress !== undefined && status.progress < 1 && status.error === undefined;

export function FileUpload(props: FileUploadProps) {
  const { t, locale } = useMessages(fileUploadMessages);
  const merged = merge({ required: false, disabled: false, invalid: false } as const, props);
  const rest = omit(
    merged,
    "required",
    "disabled",
    "invalid",
    "label",
    "description",
    "error",
    "class",
    "id",
    "aria-describedby",
    "name",
    "accept",
    "multiple",
    "maxFiles",
    "minFileSize",
    "maxFileSize",
    "value",
    "defaultValue",
    "onValueChange",
    "directory",
    "status",
    "onRetry",
    "savedFiles",
    "onRemoveSavedFile",
    "onReject",
    "dropLabel",
    "browseLabel",
    "filesLabel",
    "removeLabel",
  );
  const options = () =>
    Object.fromEntries(
      Object.entries({
        name: merged.name,
        accept: merged.accept,
        multiple: merged.multiple,
        directory: merged.directory,
        maxFiles: merged.maxFiles,
        minSize: merged.minFileSize,
        maxSize: merged.maxFileSize,
        value: merged.value,
        defaultValue: merged.defaultValue,
      }).filter(([, value]) => value !== undefined),
    );
  const removeLabel = (name: string) =>
    merged.removeLabel?.(name) ?? t("fileUpload.remove", { name });
  const removeSaved = (id: string, event: MouseEvent & { currentTarget: HTMLButtonElement }) => {
    const row = event.currentTarget.closest("li")!;
    const root = row.closest(".culmen-file-upload")!;
    const beside = (row.nextElementSibling ?? row.previousElementSibling)?.querySelector("button");
    merged.onRemoveSavedFile?.(id, changeFrom("remove-press", event));
    flush();
    if (row.isConnected) return;
    (beside ?? root.querySelector<HTMLElement>(".culmen-file-upload__trigger"))?.focus();
  };
  const retry = (file: File, event: MouseEvent & { currentTarget: HTMLButtonElement }) => {
    const button = event.currentTarget;
    const row = button.closest(".culmen-file-upload__item")!;
    merged.onRetry?.(file);
    flush();
    if (!button.isConnected) row.querySelector<HTMLElement>(".culmen-file-upload__remove")?.focus();
  };
  return (
    <Field
      class={merged.class}
      control={merged}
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
          required={merged.required && !merged.savedFiles?.length}
          disabled={merged.disabled}
          onValueChange={(value: File[], details: ChangeDetails) =>
            merged.onValueChange?.(value, attributeChange(details))
          }
          onReject={(rejected: FileUploadRejection[]) => merged.onReject?.(rejected)}
        >
          <FileInputDropzone class="culmen-file-upload__dropzone">
            <Icon icon={uploadIcon} class="culmen-file-upload__icon" decorative />
            <p class="culmen-file-upload__drop-label">
              {merged.dropLabel ?? t("fileUpload.dropLabel")}
            </p>
            <FileInputTrigger
              {...(rest as ComponentProps<typeof FileInputTrigger>)}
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
          <Show when={merged.savedFiles?.length}>
            <ul class="culmen-file-upload__list" aria-label={t("fileUpload.saved")}>
              <For each={merged.savedFiles} keyed={(saved) => saved.id}>
                {(saved) => (
                  <li class="culmen-file-upload__item">
                    <Thumbnail name={saved().name} src={saved().src} />
                    <Show
                      when={saved().href}
                      fallback={<span class="culmen-file-upload__name">{saved().name}</span>}
                    >
                      {(href) => (
                        <a class="culmen-file-upload__name" href={href()}>
                          {saved().name}
                        </a>
                      )}
                    </Show>
                    <Show when={saved().size !== undefined}>
                      <span class="culmen-file-upload__size">
                        {formatFileSize(saved().size!, locale())}
                      </span>
                    </Show>
                    <Show when={merged.onRemoveSavedFile}>
                      <button
                        class="culmen-file-upload__remove"
                        type="button"
                        disabled={merged.disabled}
                        aria-label={removeLabel(saved().name)}
                        onClick={(event) => removeSaved(saved().id, event)}
                      >
                        <Cross />
                      </button>
                    </Show>
                  </li>
                )}
              </For>
            </ul>
          </Show>
          <FileInputList
            class="culmen-file-upload__list"
            aria-label={merged.filesLabel ?? t("fileUpload.files")}
          >
            <FileInputItem class="culmen-file-upload__item">
              {({ file }: { file: File }) => (
                <>
                  <Thumbnail
                    name={file.name}
                    src={file.type.startsWith("image/") ? file : undefined}
                  />
                  <span class="culmen-file-upload__name">{relativePath(file)}</span>
                  <span class="culmen-file-upload__size">
                    {formatFileSize(file.size, locale())}
                  </span>
                  <FileInputItemRemove
                    class="culmen-file-upload__remove"
                    aria-label={removeLabel(relativePath(file))}
                  >
                    <Cross />
                  </FileInputItemRemove>
                  <Show when={isSending(merged.status?.(file))}>
                    <progress
                      class="culmen-file-upload__progress"
                      value={merged.status?.(file)?.progress}
                      aria-label={t("fileUpload.uploading", { name: relativePath(file) })}
                    />
                  </Show>
                  <Show when={merged.status?.(file)?.error}>
                    {(problem) => (
                      <span class="culmen-file-upload__problem">
                        <span
                          role="status"
                          ref={createNotice(undefined, () => `${relativePath(file)}: ${problem()}`)}
                        >
                          {problem()}
                        </span>
                        <Show when={merged.onRetry}>
                          <button
                            class="culmen-button"
                            type="button"
                            data-variant="ghost"
                            data-size="sm"
                            disabled={merged.disabled}
                            aria-label={t("fileUpload.retryFile", { name: relativePath(file) })}
                            onClick={(event) => retry(file, event)}
                          >
                            {t("fileUpload.retry")}
                          </button>
                        </Show>
                      </span>
                    )}
                  </Show>
                </>
              )}
            </FileInputItem>
          </FileInputList>
        </FileInput>
      )}
    </Field>
  );
}
