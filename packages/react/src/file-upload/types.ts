import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/file-upload";
import type { FieldText } from "../field/types.ts";

type FileUploadSpecProps = SpecProps<typeof spec>;

export interface FileUploadRejection {
  file: File;
  reasons: readonly string[];
}

export interface FileUploadProps extends FileUploadSpecProps, FieldText {
  className?: string | undefined;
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
