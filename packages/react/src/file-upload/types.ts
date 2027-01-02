import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/file-upload";
import type { ComponentPropsWithRef } from "react";
import type { FieldControlIds, FieldText } from "../field/types.ts";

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
    FieldText,
    FieldControlIds,
    Omit<
      ComponentPropsWithRef<"button">,
      | keyof FileUploadSpecProps
      | keyof FieldText
      | keyof FieldControlIds
      | "children"
      | "name"
      | "type"
      | "value"
      | "defaultValue"
    > {
  className?: string | undefined;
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
